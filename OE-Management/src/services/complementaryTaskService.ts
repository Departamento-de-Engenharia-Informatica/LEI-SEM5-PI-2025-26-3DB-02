/**
 * ComplementaryTaskService
 *
 * Application service responsible for the Complementary Task use cases.
 * It validates input coming from the API layer, enforces cross-aggregate rules,
 * coordinates repositories (tasks and categories), and returns Results with DTOs.
 *
 * Main responsibilities:
 * - Create (record) new complementary tasks
 * - List tasks using optional filters
 * - Update existing tasks while preserving the task identity (id)
 * - Enforce scheduling rules (no overlapping tasks per team)
 * - Enforce consistency rules (impactsOperations cannot be true for completed/cancelled)
 *
 * Notes:
 * - Domain creation and validation is delegated to ComplementaryTask.create(...)
 * - Persistence is handled by IComplementaryTaskRepo (MongoDB/Mongoose implementation)
 * - Category validation is done via IComplementaryTaskCategoryRepo
 */

import { Service, Inject, Container } from 'typedi';
import { IComplementaryTaskService } from './IServices/IComplementaryTaskService';
import { IComplementaryTaskRepo } from '../repos/IRepos/IComplementaryTaskRepo';
import { IComplementaryTaskCategoryRepo } from '../repos/IRepos/IComplementaryTaskCategoryRepo';
import { IVVERepo } from '../repos/IRepos/IVVERepo';
import { ComplementaryTaskMap } from '../mappers/ComplementaryTaskMap';
import { ComplementaryTask } from '../domain/complementaryTask/ComplementaryTask';
import { Result } from '../core/logic/Result';
import { IComplementaryTaskDTO } from '../dto/IComplementaryTaskDTO';
import config from '../config';
import { TaskStatus } from '../domain/complementaryTask/TaskStatus';
import Logger from '../loaders/logger';

@Service({ name: config.services.complementaryTask.name })
export default class ComplementaryTaskService implements IComplementaryTaskService {
    
    /**
     * Parameterless constructor.
     * By using an empty constructor, the service bypasses eager dependency injection
     * during the application's bootstrap phase. This effectively eliminates
     * initialization-order conflicts and "circular dependency" deadlocks.
     */
    constructor() {}

    /**
     * Lazy-loaded getter for the Task Repository.
     * Resolves the IComplementaryTaskRepo instance on-demand from the TypeDI Container.
     * Ensures the persistence layer for tasks is fully initialized before access.
     * @private
     */
    private get taskRepo(): IComplementaryTaskRepo {
        return Container.get(config.repos.complementaryTask.name);
    }

    /**
     * Lazy-loaded getter for the Category Repository.
     * Dynamically retrieves the repository responsible for task category
     * validation and resolution. This "Just-In-Time" resolution ensures
     * the repository is available even if its schema compilation was delayed.
     * @private
     */
    private get categoryRepo(): IComplementaryTaskCategoryRepo {
        return Container.get(config.repos.complementaryTaskCategory.name);
    }

    /**
     * Lazy-loaded getter for the Vessel Visit Execution (VVE) Repository.
     * Used to validate the execution context associated with a task.
     * Resolving this via a getter prevents startup crashes in the event of
     * complex cross-references between the Task and VVE modules.
     * @private
     */
    private get vveRepo(): IVVERepo {
        return Container.get(config.repos.vve.name);
    }

    /**
     * Records a new complementary task.
     *
     * Workflow:
     * 1) Validates that the associated Vessel Visit Execution (VVE) exists
     * 2) Validates that the task category exists
     * 3) Validates and normalizes the TaskStatus
     * 4) Enforces the impactsOperations vs status rule
     * 5) Validates schedule conflicts for the responsible team
     * 6) Computes endTime from category.duration
     * 7) Builds the domain aggregate, persists it, and returns the DTO
     *
     * @param taskDTO DTO containing the task data
     * @returns Result.ok(taskDTO) or Result.fail with a descriptive error message
     *
     * Business Rules:
     * - If VVE status is 'COMPLETED', no new tasks can be created.
     * - 'impactsOperations' is automatically set:
     * TRUE if VVE is 'IN_PROGRESS',
     * FALSE if VVE is 'COMPLETED' or 'SUSPENDED'.
     */
    public recordTask = async (taskDTO: IComplementaryTaskDTO): Promise<Result<IComplementaryTaskDTO>> => {
        try {
            // 1. Validate VVE existence and retrieve its current status
            const vve = await this.vveRepo.findByDomainId(taskDTO.vveId);
            if (!vve) {
                return Result.fail<IComplementaryTaskDTO>(`Vessel Visit Execution ${taskDTO.vveId} not found.`);
            }

            // Start date cannot be in the pass
            const now = new Date();
            const requestedStart = new Date(taskDTO.startTime);

            if (isNaN(requestedStart.getTime())) {
                return Result.fail<IComplementaryTaskDTO>("Invalid start time format.");
            }

            if (requestedStart < now) {
                return Result.fail<IComplementaryTaskDTO>(
                    "Task start time cannot be in the past. Please select a future date and time."
                );
            }

            // 2. Rule: Cannot create tasks for a closed lifecycle
            if (vve.status === 'COMPLETED') {
                return Result.fail<IComplementaryTaskDTO>(
                    `Cannot create tasks for VVE ${taskDTO.vveId} because it is already COMPLETED.`
                );
            }

            // 3. Auto-determine impactsOperations based on VVE status
            // If the vessel is actively in port (IN_PROGRESS), the task impacts operations.
            const derivedImpactsOperations = (vve.status === 'IN_PROGRESS');

            // 4. Validate category
            const category = await this.categoryRepo.findByCode(taskDTO.category.code);
            if (!category) return Result.fail<IComplementaryTaskDTO>('Category not found');

            // 5. Parse and validate requested task status
            const statusOrError = this.parseTaskStatus(taskDTO.status);
            if (statusOrError.isFailure) return Result.fail<IComplementaryTaskDTO>(statusOrError.error);
            const status = statusOrError.getValue();

            // 6. Validate team schedule conflicts
            const scheduleOrError = await this.validateTeamSchedule(
                taskDTO.responsibleTeam,
                taskDTO.startTime,
                category.duration
            );
            if (scheduleOrError.isFailure) return Result.fail<IComplementaryTaskDTO>(scheduleOrError.error);

            const { start, end } = scheduleOrError.getValue();

            // 7. Create Domain Aggregate with derived impact value
            const taskOrError = ComplementaryTask.create({
                category,
                responsibleTeam: taskDTO.responsibleTeam,
                startTime: start,
                endTime: end,
                status,
                impactsOperations: derivedImpactsOperations, // System-calculated value
                vveId: taskDTO.vveId
            });

            if (taskOrError.isFailure) return Result.fail<IComplementaryTaskDTO>(taskOrError.error);

            const taskResult = taskOrError.getValue();
            await this.taskRepo.save(taskResult);

            return Result.ok<IComplementaryTaskDTO>(ComplementaryTaskMap.toDTO(taskResult));
        } catch (e) {
            throw e;
        }
    }

    /**
     * Validates whether a task time window conflicts with another task
     * assigned to the same responsible team.
     *
     * This method:
     * - Parses the provided startTime into a Date
     * - Ensures the category duration is valid (> 0)
     * - Computes endTime = startTime + durationMinutes
     * - Queries the repository for overlapping tasks for the same team
     *
     * Overlap condition:
     * - startTime < other.endTime AND endTime > other.startTime
     *
     * @param team Responsible team identifier
     * @param startTime Raw start time value (typically an ISO string)
     * @param durationMinutes Task duration in minutes
     * @returns Result.ok({ start, end }) if valid, Result.fail(message) if invalid or conflicting
     */
    private async validateTeamSchedule(
        team: string,
        startTime: unknown,
        durationMinutes: number,
        excludeTaskId?: string
    ): Promise<Result<{ start: Date; end: Date }>> {
        const start = new Date(startTime as any);
        if (Number.isNaN(start.getTime())) {
            return Result.fail('Invalid startTime');
        }

        if (durationMinutes <= 0) {
            return Result.fail('Category duration must be greater than 0');
        }

        const end = new Date(start.getTime() + durationMinutes * 60 * 1000);

        const conflict = await this.taskRepo.findOverlappingForTeam(team, start, end, excludeTaskId);

        if (conflict) {
            return Result.fail(
                `Task time conflict for team '${team}' between ${start.toISOString()} and ${end.toISOString()}, already as an Complementary Task associated in the given period time.`
            );
        }

        return Result.ok({ start, end });
    }

    /**
     * Parses and validates a TaskStatus value.
     *
     * Rules:
     * - The value must be a non-empty string
     * - The value is normalized to lowercase
     * - The normalized value must be one of the TaskStatus enum values
     *
     * @param raw Raw input status value (typically provided by the API)
     * @returns Result.ok(TaskStatus) if valid, Result.fail(message) otherwise
     */
    private parseTaskStatus(raw: unknown): Result<TaskStatus> {
        if (typeof raw !== 'string' || raw.trim().length === 0) {
            return Result.fail<TaskStatus>('Task status is required');
        }

        const normalized = raw.trim().toLowerCase();

        const allowed = Object.values(TaskStatus);
        if (!allowed.includes(normalized as TaskStatus)) {
            return Result.fail<TaskStatus>(`Invalid task status '${raw}'. Allowed: ${allowed.join(', ')}`);
        }

        return Result.ok<TaskStatus>(normalized as TaskStatus);
    }

    /**
     * Validates the business rule relating impactsOperations and status.
     *
     * Rule:
     * - impactsOperations cannot be true when status is COMPLETED or CANCELLED
     *
     * @param status Normalized task status
     * @param impactsOperations Whether the task impacts operations
     * @returns Result.ok() when valid, Result.fail(message) when invalid
     */
    private validateImpactVsStatus(status: TaskStatus, impactsOperations: boolean): Result<void> {
        const nonImpactingStatuses = [TaskStatus.CANCELLED];

        if (impactsOperations && nonImpactingStatuses.includes(status)) {
            return Result.fail<void>(`impactsOperations cannot be true when status is '${status}'`);
        }

        return Result.ok<void>();
    }

    /**
     * Retrieves a list of complementary tasks based on optional filtering criteria.
     * * This method performs cross-entity resolution and data enrichment:
     * 1. Resolves a vessel name into specific Vessel Visit Execution (VVE) IDs.
     * 2. Queries tasks using the resolved IDs or specific status/VVE filters.
     * 3. Enriches each task DTO with the corresponding Vessel Name by cross-referencing the VVE repository.
     * * @param filters - An object containing optional search criteria.
     * @param filters.vesselName - The name of the vessel to filter by.
     * @param filters.vveId - A specific Vessel Visit Execution identifier.
     * @param filters.status - The current execution status of the task.
     * * @returns A Promise resolving to a Result object containing an array of enriched IComplementaryTaskDTOs.
     */
    public listTasks = async (filters: any): Promise<Result<IComplementaryTaskDTO[]>> => {
        let targetVveIds: string[] = [];

        // Step 1: Vessel Name Resolution
        // If a vessel name is provided, find all matching VVE IDs to narrow the task search scope.
        if (filters.vesselName) {
            const allVves = await this.vveRepo.findAll();
            targetVveIds = allVves
                .filter(vve => vve.props.vesselId.toLowerCase() === filters.vesselName.toLowerCase())
                .map(vve => vve.id.toString());

            // If no VVEs match the vessel name, return an empty result early.
            if (targetVveIds.length === 0) return Result.ok<IComplementaryTaskDTO[]>([]);
        }

        // Step 2: Task Retrieval
        // Query the task repository using the VVE ID, resolved VVE list, and status filters.
        const tasks = await this.taskRepo.findAllWithFilters({
            vveId: filters.vveId,
            vveIds: targetVveIds.length > 0 ? targetVveIds : undefined,
            status: filters.status
        });

        // Step 3: Data Enrichment (Vessel Name Injection)
        // To provide a better UI experience, we inject the Vessel Name into each task DTO.
        // We fetch all VVEs once to perform an efficient in-memory join.
        const allVvesForNames = await this.vveRepo.findAll();

        const dtos = tasks.map(t => {
            const dto = ComplementaryTaskMap.toDTO(t);

            // Match the specific task to its parent VVE to retrieve the Vessel ID/Name.
            const associatedVve = allVvesForNames.find(v => v.id.toString() === t.vveId);

            // Assign the vessel name to the DTO or use a fallback if not found.
            dto.vesselName = associatedVve ? associatedVve.props.vesselId : "Unknown Vessel";

            return dto;
        });

        return Result.ok<IComplementaryTaskDTO[]>(dtos);
    }

    /**
     * Updates an existing complementary task, preserving its identity (id).
     *
     * Rules:
     * - The task id is required and cannot be changed
     * - If category changes, the new category must exist
     * - Status must be valid according to TaskStatus enum
     * - impactsOperations rule must hold for the final status
     * - The team schedule must remain conflict-free after applying changes
     * - endTime is recomputed based on the (final) category duration and (final) startTime
     *
     * The update is applied on the existing aggregate instance (domain object),
     * and then persisted via the repository.
     *
     * @param taskDTO DTO containing the updated task fields
     * @returns Result.ok(updatedTaskDTO) when successful, Result.fail(message) otherwise
     */
    public updateTask = async (taskDTO: IComplementaryTaskDTO): Promise<Result<IComplementaryTaskDTO>> => {
        if (!taskDTO?.id || typeof taskDTO.id !== 'string' || taskDTO.id.trim().length === 0) {
            return Result.fail<IComplementaryTaskDTO>('Task id is required');
        }

        const existing = await this.taskRepo.findById(taskDTO.id.trim());
        if (!existing) return Result.fail<IComplementaryTaskDTO>('Task not found');

        // Category
        let category = existing.props.category;
        if (taskDTO.category?.code && taskDTO.category.code !== existing.props.category.code) {
            const found = await this.categoryRepo.findByCode(taskDTO.category.code);
            if (!found) return Result.fail<IComplementaryTaskDTO>('Category not found');
            category = found;
        }

        // Status
        const rawStatus = taskDTO.status ?? existing.status;
        const statusOrError = this.parseTaskStatus(rawStatus);
        if (statusOrError.isFailure) {
            return Result.fail<IComplementaryTaskDTO>(
                (statusOrError as any).errorValue ?? (statusOrError as any).error
            );
        }

        const finalStatus = statusOrError.getValue();
        const finalImpacts = taskDTO.impactsOperations ?? existing.impactsOperations;

        // Validate impactsOperations rule against the final status
        const impactRule = this.validateImpactVsStatus(finalStatus, finalImpacts);
        if (impactRule.isFailure) {
            return Result.fail<IComplementaryTaskDTO>(
                (impactRule as any).errorValue ?? (impactRule as any).error
            );
        }

        // Team and startTime
        const responsibleTeam = taskDTO.responsibleTeam ?? existing.responsibleTeam;
        const startTimeRaw = taskDTO.startTime ?? existing.startTime.toISOString();

        // Recompute endTime and validate conflicts
        const scheduleOrError = await this.validateTeamSchedule(responsibleTeam, startTimeRaw, category.duration, existing.id.toString());

        if (scheduleOrError.isFailure) {
            return Result.fail<IComplementaryTaskDTO>(
                (scheduleOrError as any).errorValue ?? (scheduleOrError as any).error
            );
        }

        const { start, end } = scheduleOrError.getValue();

        // Apply changes to the existing aggregate
        const upd = existing.update({
            category,
            responsibleTeam,
            startTime: start,
            endTime: end,
            status: finalStatus,
            impactsOperations: finalImpacts,
            vveId: taskDTO.vveId ?? existing.vveId
        });

        if (upd.isFailure) {
            return Result.fail<IComplementaryTaskDTO>((upd as any).errorValue ?? (upd as any).error);
        }

        await this.taskRepo.save(existing);
        return Result.ok<IComplementaryTaskDTO>(ComplementaryTaskMap.toDTO(existing));
    }
}