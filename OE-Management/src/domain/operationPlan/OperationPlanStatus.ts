/**
 * Enum representing the various lifecycle stages of an Operation Plan.
 * Used to track the progress of a vessel's operation within the port.
 */
export enum OperationPlanStatus {
    /** The operation is planned and assigned to a time slot. */
    SCHEDULED = 'SCHEDULED',
    /** The vessel has arrived and the operation is currently in progress. */
    STARTED = 'STARTED',
    /** The operation has been finished and the vessel has departed. */
    COMPLETED = 'COMPLETED',
    /** The operation is behind schedule relative to its desired departure time. */
    DELAYED = 'DELAYED'
}