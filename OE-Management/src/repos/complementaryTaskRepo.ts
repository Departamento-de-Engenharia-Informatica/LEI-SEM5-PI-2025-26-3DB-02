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

import { Service, Inject } from 'typedi';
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
     * Creates an instance of ComplementaryTaskRepo.
     *
     * @param taskSchema Mongoose model for ComplementaryTask persistence documents
     */
    constructor(
        @Inject('complementaryTaskSchema')
        private taskSchema: Model<IComplementaryTaskPersistence & Document>
    ) {}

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
     * Retrieves tasks using optional filters.
     *
     * Supported filters:
     * - vveId: restrict tasks to a specific vessel visit event
     * - status: restrict tasks by lifecycle status
     * - responsibleTeam: restrict tasks assigned to a specific team
     *
     * Results are sorted by startTime ascending.
     *
     * @param filters Optional query filters
     * @returns List of matching tasks mapped to domain aggregates
     */
    public async findAllWithFilters(filters: {
        vveId?: string;
        status?: string;
        responsibleTeam?: string;
    }): Promise<ComplementaryTask[]> {
        const query: any = {};

        if (filters?.vveId) query.vveId = filters.vveId;
        if (filters?.status) query.status = filters.status;
        if (filters?.responsibleTeam) query.responsibleTeam = filters.responsibleTeam;

        const records = await this.taskSchema.find(query).sort({ startTime: 1 });
        return records.map(r => ComplementaryTaskMap.toDomain(r));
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
        end: Date
    ): Promise<ComplementaryTask | null> {
        const record = await this.taskSchema.findOne({
            responsibleTeam: team,
            status: 'ongoing',
            startTime: { $lt: end },
            endTime: { $gt: start }
        });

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
}