/**
 * Enumerates the lifecycle states of a Vessel Visit Execution.
 *
 * - IN_PROGRESS: Execution has started and is currently ongoing
 * - COMPLETED: Execution has finished successfully
 * - SUSPENDED: Execution is temporarily halted (operational interruption)
 */
export enum ExecutionStatus {
    IN_PROGRESS = "IN_PROGRESS",
    COMPLETED = "COMPLETED",
    SUSPENDED = "SUSPENDED"
}
