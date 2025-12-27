/**
 * Interface for ComplementaryTask Repository.
 * Defines the data access contract for specific Complementary Tasks.
 */
import { Repo } from "../../core/infra/Repo";
import { ComplementaryTask } from "../../domain/complementaryTask/ComplementaryTask";
import { ComplementaryTaskId } from "../../domain/complementaryTask/ComplementaryTaskId";

export interface IComplementaryTaskRepo extends Repo<ComplementaryTask> {
    save(task: ComplementaryTask): Promise<ComplementaryTask>;
    findById(id: ComplementaryTaskId | string): Promise<ComplementaryTask | null>;

    /**
     * Finds all tasks associated with a specific Vessel Visit Event (VVE).
     */
    findByVveId(vveId: string): Promise<ComplementaryTask[]>;

    /**
     * Retrieves all complementary tasks in the system.
     */
    findAll(): Promise<ComplementaryTask[]>;

    /**
     * Finds tasks that are currently 'ongoing' and marked as having an operational impact.
     */
    findOngoingImpacting(): Promise<ComplementaryTask[]>;

    /**
     * Finds tasks that are currently overlapping a determined team.
     */
    findOverlappingForTeam(team: string, start: Date, end: Date, excludeDomainId?: string): Promise<ComplementaryTask | null>;

    /**
     * Retrieves complementary tasks that match the given optional filters.
     *
     * This method allows querying tasks by different criteria. Any combination
     * of filters may be provided, and only the specified ones will be applied.
     *
     * @param filters Filtering criteria
     * @param filters.vveId Optional Vessel Visit Event identifier to filter tasks
     * @param filters.status Optional task status (e.g., ongoing, completed, cancelled)
     * @param filters.responsibleTeam Optional identifier of the responsible team
     *
     * @returns A promise resolving to a list of matching ComplementaryTask aggregates
     */
    findAllWithFilters(filters: {
        vveId?: string;
        status?: string;
        responsibleTeam?: string;
    }): Promise<ComplementaryTask[]>;

    /**
     * Finds an overlapping complementary task for a given team and time window,
     * excluding a specific task by its domain identifier.
     *
     * This method is typically used during task updates to ensure that the
     * updated task does not conflict with other tasks assigned to the same
     * responsible team, while ignoring the task being updated.
     *
     * A conflict exists when another task overlaps the given time interval
     * (start < other.end AND end > other.start).
     *
     * @param team Identifier of the responsible team
     * @param start Start time of the interval to check
     * @param end End time of the interval to check
     * @param excludeDomainId Domain identifier of the task to exclude from the check
     *
     * @returns A promise resolving to the conflicting ComplementaryTask if found,
     *          or null if no conflict exists
     */
    findOverlappingForTeamExcludingTask(
        team: string,
        start: Date,
        end: Date,
        excludeDomainId: string
    ): Promise<ComplementaryTask | null>;

    /**
     * Retrieves all complementary tasks associated with a specific Vessel Visit Execution (VVE).
     * * This method is essential for cross-aggregate validation, particularly for
     * Requirement 4.1.11, where a VVE can only be marked as 'COMPLETED' if all
     * associated cargo operations (tasks) are finished.
     *
     * @param vveId - The unique business identifier of the execution (e.g., "Visit-ULCV-003-EXE-01").
     * @returns A promise resolving to an array of ComplementaryTask domain aggregates
     * linked to the specified execution.
     */
    findByVveId(vveId: string): Promise<ComplementaryTask[]>;
}