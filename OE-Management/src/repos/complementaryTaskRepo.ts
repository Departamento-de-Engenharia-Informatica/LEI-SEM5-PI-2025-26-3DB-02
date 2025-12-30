/**
 * ComplementaryTaskRepo
 *
 * Mongoose-based repository for the ComplementaryTask aggregate.
 * This class is the persistence adapter responsible for storing and retrieving
 * ComplementaryTask data from MongoDB using a Mongoose model.
 *
 * Notes:
 * - The persistence identifier is stored in MongoDB as `domainId`
 * - Mapping between layers is performed by ComplementaryTaskMap:
 *   - Domain to Persistence via `toPersistence`
 *   - Persistence to Domain via `toDomain`
 * - Overlap queries use a half-open interval strategy:
 *   startTime < end AND endTime > start
 *   This flags any intersection between two time windows
 */

import { Service, Inject, Container } from 'typedi';
import { IComplementaryTaskRepo } from './IRepos/IComplementaryTaskRepo';
import { ComplementaryTask } from '../domain/complementaryTask/ComplementaryTask';
import { ComplementaryTaskId } from '../domain/complementaryTask/ComplementaryTaskId';
import { ComplementaryTaskMap } from '../mappers/ComplementaryTaskMap';
import { Model, Document } from 'mongoose';
import { IComplementaryTaskPersistence } from '../dataschema/IComplementaryTaskPersistence';
import config from '../config';

@Service({ name: config.repos.complementaryTask.name })
export default class ComplementaryTaskRepo implements IComplementaryTaskRepo {
    
    /**
     * Parameterless constructor.
     * By using an empty constructor, the repository avoids eager dependency
     * resolution at startup. This ensures that the repository remains
     * lightweight during the initial application bootstrap and prevents
     * errors if the database connection is still being established.
     */
    constructor() {}

    /**
     * Lazy-loaded getter for the Complementary Task Mongoose Model.
     * * This property dynamically resolves the 'complementaryTaskSchema' from
     * the TypeDI Container at runtime. This "Just-In-Time" resolution
     * is a best practice for persistence layers because:
     * * 1. Schema Availability: Guarantees the Mongoose schema is fully
     * registered and compiled before any database query is attempted.
     * 2. Connection Resilience: Prevents repository instantiation failures
     * during the asynchronous MongoDB connection handshake.
     * 3. Type Integrity: Maintains full TypeScript support for the persistence
     * document interface and Mongoose query methods.
     * * @returns {Model<IComplementaryTaskPersistence & Document>} The Mongoose model instance.
     * @private
     */
    private get taskSchema(): Model<IComplementaryTaskPersistence & Document> {
        return Container.get('complementaryTaskSchema');
    }
    
    /**
     * Checks whether a ComplementaryTask already exists in persistence.
     *
     * @param task Domain aggregate to check
     * @returns true if a document with the same domainId exists, otherwise false
     */
    public async exists(task: ComplementaryTask): Promise<boolean> {
        const idX =
            task.id instanceof ComplementaryTaskId
                ? (<ComplementaryTaskId>task.id).id.toValue()
                : task.id;

        const res = await this.taskSchema.findOne({ domainId: idX });
        return !!res;
    }

    /**
     * Saves a ComplementaryTask aggregate.
     *
     * Behavior:
     * - If a document with the same domainId exists, it updates it
     * - Otherwise, it creates a new document
     *
     * @param task Domain aggregate to persist
     * @returns The persisted domain aggregate re-hydrated from MongoDB
     */
    public async save(task: ComplementaryTask): Promise<ComplementaryTask> {
        const query = { domainId: task.id.toString() };
        const rawTask = ComplementaryTaskMap.toPersistence(task);

        const taskDocument = await this.taskSchema.findOne(query);

        if (taskDocument) {
            // Update existing document fields
            taskDocument.category = rawTask.category;
            taskDocument.responsibleTeam = rawTask.responsibleTeam;
            taskDocument.startTime = rawTask.startTime;
            taskDocument.endTime = rawTask.endTime;
            taskDocument.status = rawTask.status;
            taskDocument.impactsOperations = rawTask.impactsOperations;
            taskDocument.vveId = rawTask.vveId;

            await taskDocument.save();
            return ComplementaryTaskMap.toDomain(taskDocument);
        } else {
            // Create new document
            const created = await this.taskSchema.create(rawTask);
            return ComplementaryTaskMap.toDomain(created);
        }
    }

    /**
     * Finds a task by its identifier.
     *
     * @param id Task id (domain id), either as a ComplementaryTaskId or a raw string
     * @returns The task as a domain aggregate, or null if not found
     */
    public async findById(
        id: ComplementaryTaskId | string
    ): Promise<ComplementaryTask | null> {
        const domainId = id instanceof ComplementaryTaskId ? id.id.toValue() : id;
        const record = await this.taskSchema.findOne({ domainId });

        return record ? ComplementaryTaskMap.toDomain(record) : null;
    }

    /**
     * Finds all tasks associated with a given Vessel Visit Event identifier.
     *
     * @param vveId Vessel Visit Event id
     * @returns List of tasks mapped to domain aggregates
     */
    public async findByVveId(vveId: string): Promise<ComplementaryTask[]> {
        const records = await this.taskSchema.find({ vveId });
        return records.map(record => ComplementaryTaskMap.toDomain(record));
    }

    /**
     * Finds ongoing tasks that currently impact operations.
     *
     * This query is intended to support monitoring views, dashboards,
     * or operational impact checks.
     *
     * @returns List of ongoing, impacting tasks mapped to domain aggregates
     */
    public async findOngoingImpacting(): Promise<ComplementaryTask[]> {
        const records = await this.taskSchema.find({
            status: 'ongoing',
            impactsOperations: true
        });

        return records.map(record => ComplementaryTaskMap.toDomain(record));
    }

    /**
     * Retrieves all complementary tasks stored in the database.
     *
     * @returns List of all tasks mapped to domain aggregates
     */
    public async findAll(): Promise<ComplementaryTask[]> {
        const records = await this.taskSchema.find({});
        return records.map(record => ComplementaryTaskMap.toDomain(record));
    }

    /**
     * Retrieves a collection of complementary tasks from the database based on provided criteria.
     * * This method supports flexible filtering for:
     * - A single specific Vessel Visit Execution (vveId).
     * - A list of multiple execution IDs (vveIds), typically used when searching by Vessel Name.
     * - Current operational status (e.g., 'ongoing', 'completed').
     *
     * Logic:
     * - If a specific 'vveId' is provided, it takes precedence.
     * - If a list of 'vveIds' is provided, it performs a set inclusion search ($in).
     * - All results are mapped from the persistence schema back to domain aggregates.
     *
     * @param filters - An object containing search parameters:
     * - vveId?: string (Single execution ID)
     * - vveIds?: string[] (Array of execution IDs)
     * - status?: string (Task lifecycle status)
     * @returns A promise resolving to an array of ComplementaryTask domain entities.
     */
    public async findAllWithFilters(filters: any): Promise<ComplementaryTask[]> {
        const query: any = {};

        // Filter by a single specific execution ID
        if (filters.vveId) {
            query.vveId = filters.vveId;
        }
        // Filter by multiple IDs (useful for vessel-to-vve resolution)
        else if (filters.vveIds && filters.vveIds.length > 0) {
            query.vveId = { $in: filters.vveIds };
        }

        // Filter by lifecycle status if provided
        if (filters.status) {
            query.status = filters.status;
        }

        const records = await this.taskSchema.find(query);

        // Convert database records to domain aggregates using the Mapper
        return records.map(record => ComplementaryTaskMap.toDomain(record));
    }

    /**
     * Finds an overlapping task for a given team within a time window.
     *
     * Overlap rule:
     * - A conflict exists when (existing.startTime < end) AND (existing.endTime > start)
     *
     * This method is typically used when creating new tasks to prevent
     * two ongoing tasks being assigned to the same team at overlapping times.
     *
     * @param team Responsible team identifier
     * @param start Proposed start time
     * @param end Proposed end time
     * @returns The first overlapping task found, or null if none exists
     */
    public async findOverlappingForTeam(
        team: string,
        start: Date,
        end: Date,
        excludeDomainId?: string
    ): Promise<ComplementaryTask | null> {
        const query: any = {
            responsibleTeam: team,
            status: 'ongoing',
            startTime: { $lt: end },
            endTime: { $gt: start }
        };
        
        if (excludeDomainId) {
            query.domainId = { $ne: excludeDomainId };
        }

        const record = await this.taskSchema.findOne(query);

        return record ? ComplementaryTaskMap.toDomain(record) : null;
    }

    /**
     * Finds an overlapping task for a given team within a time window,
     * excluding a specific task id.
     *
     * Use case:
     * - Updating a task without falsely detecting itself as a conflict
     *
     * Overlap rule:
     * - A conflict exists when (existing.startTime < end) AND (existing.endTime > start)
     *
     * @param team Responsible team identifier
     * @param start Proposed start time
     * @param end Proposed end time
     * @param excludeDomainId Domain id of the task being updated
     * @returns The first overlapping task found (excluding the provided id), or null if none exists
     */
    public async findOverlappingForTeamExcludingTask(
        team: string,
        start: Date,
        end: Date,
        excludeDomainId: string
    ): Promise<ComplementaryTask | null> {
        const record = await this.taskSchema.findOne({
            domainId: { $ne: excludeDomainId },
            responsibleTeam: team,
            status: 'ongoing',
            startTime: { $lt: end },
            endTime: { $gt: start }
        });

        return record ? ComplementaryTaskMap.toDomain(record) : null;
    }

    /**
     * Retrieves all complementary tasks associated with a specific Vessel Visit Execution (VVE).
     * * This method is primarily used during the VVE completion workflow to verify if
     * there are any pending or ongoing cargo operations linked to the execution.
     * * Logic:
     * - Queries the collection using the unique VVE identifier.
     * - Maps the resulting database documents back into domain aggregates to ensure
     * business rules can be evaluated against the latest state.
     * * @param vveId - The unique domain identifier of the Vessel Visit Execution (e.g., "Visit-ULCV-003-EXE-01").
     * @returns A promise resolving to an array of ComplementaryTask domain entities.
     */
    public async findByVveId(vveId: string): Promise<ComplementaryTask[]> {
        // Define the query criteria based on the execution link
        const query = { vveId: vveId };

        // Execute the search against the Task collection
        const taskRecords = await this.taskSchema.find(query);

        // Rehydrate the data into domain objects using the static Mapper
        return taskRecords.map(record => ComplementaryTaskMap.toDomain(record));
    }
}