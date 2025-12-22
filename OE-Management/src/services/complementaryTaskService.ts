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

import { Service, Inject } from 'typedi';
import { IComplementaryTaskService } from './IServices/IComplementaryTaskService';
import { IComplementaryTaskRepo } from '../repos/IRepos/IComplementaryTaskRepo';
import { IComplementaryTaskCategoryRepo } from '../repos/IRepos/IComplementaryTaskCategoryRepo';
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
     * Creates an instance of ComplementaryTaskService.
     *
     * @param taskRepo Repository used to persist and query tasks
     * @param categoryRepo Repository used to validate and resolve task categories
     */
    constructor(
        @Inject(config.repos.complementaryTask.name) private taskRepo: IComplementaryTaskRepo,
        @Inject(config.repos.complementaryTaskCategory.name) private categoryRepo: IComplementaryTaskCategoryRepo
    ) {}

    /**
     * Records a new complementary task.
     *
     * Workflow:
     * 1) Validates that the category exists
     * 2) Validates and normalizes the TaskStatus
     * 3) Enforces the impactsOperations vs status rule
     * 4) Validates schedule conflicts for the responsible team
     * 5) Computes endTime from category.duration
     * 6) Builds the domain aggregate and persists it
     * 7) Returns the created task as a DTO
     *
     * @param taskDTO DTO containing the task data provided by the API layer
     * @returns Result.ok(taskDTO) on success, Result.fail(message) on validation or rule failures
     */
    public async recordTask(taskDTO: IComplementaryTaskDTO): Promise<Result<IComplementaryTaskDTO>> {
        try {
            // Validate category exists
            const category = await this.categoryRepo.findByCode(taskDTO.category.code);
            if (!category) return Result.fail<IComplementaryTaskDTO>('Category not found');

            // Validate task status
            const statusOrError = this.parseTaskStatus(taskDTO.status);
            if (statusOrError.isFailure) {
                return Result.fail<IComplementaryTaskDTO>(
                    (statusOrError as any).errorValue ?? (statusOrError as any).error
                );
            }

            const status = statusOrError.getValue();

            // Validate impactsOperations rule against status
            const impactRule = this.validateImpactVsStatus(status, taskDTO.impactsOperations);
            if (impactRule.isFailure) {
                return Result.fail<IComplementaryTaskDTO>(
                    (impactRule as any).errorValue ?? (impactRule as any).error
                );
            }

            // Validate schedule conflicts for the responsible team
            const scheduleOrError = await this.validateTeamSchedule(
                taskDTO.responsibleTeam,
                taskDTO.startTime,
                category.duration
            );

            if (scheduleOrError.isFailure) {
                return Result.fail<IComplementaryTaskDTO>(
                    (scheduleOrError as any).errorValue ?? (scheduleOrError as any).error
                );
            }

            const { start, end } = scheduleOrError.getValue();

            // Create Domain Aggregate
            const taskOrError = ComplementaryTask.create({
                category,
                responsibleTeam: taskDTO.responsibleTeam,
                startTime: start,
                endTime: end,
                status,
                impactsOperations: taskDTO.impactsOperations,
                vveId: taskDTO.vveId
            });

            if (taskOrError.isFailure) {
                return Result.fail<IComplementaryTaskDTO>(
                    (taskOrError as any).errorValue ?? (taskOrError as any).error
                );
            }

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
        durationMinutes: number
    ): Promise<Result<{ start: Date; end: Date }>> {
        const start = new Date(startTime as any);
        if (Number.isNaN(start.getTime())) {
            return Result.fail('Invalid startTime');
        }

        if (durationMinutes <= 0) {
            return Result.fail('Category duration must be greater than 0');
        }

        const end = new Date(start.getTime() + durationMinutes * 60 * 1000);

        const conflict = await this.taskRepo.findOverlappingForTeam(team, start, end);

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
        const nonImpactingStatuses = [TaskStatus.COMPLETED, TaskStatus.CANCELLED];

        if (impactsOperations && nonImpactingStatuses.includes(status)) {
            return Result.fail<void>(`impactsOperations cannot be true when status is '${status}'`);
        }

        return Result.ok<void>();
    }

    /**
     * Lists tasks using optional query filters.
     *
     * Delegates the query to the repository and maps the resulting aggregates
     * to DTOs for the API layer.
     *
     * Supported filters (optional):
     * - vveId
     * - status
     * - responsibleTeam
     *
     * @param filters Filter object provided by the API controller
     * @returns Result.ok(listOfTaskDTOs)
     */
    public async listTasks(filters: any): Promise<Result<IComplementaryTaskDTO[]>> {
        const tasks = await this.taskRepo.findAllWithFilters({
            vveId: filters.vveId,
            status: filters.status,
            responsibleTeam: filters.responsibleTeam
        });

        const dtos = tasks.map(t => ComplementaryTaskMap.toDTO(t));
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
    public async updateTask(taskDTO: IComplementaryTaskDTO): Promise<Result<IComplementaryTaskDTO>> {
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
        const scheduleOrError = await this.validateTeamSchedule(responsibleTeam, startTimeRaw, category.duration);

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