/**
 * Interface representing the persistence schema for the Vessel Visit Execution (VVE) Aggregate.
 * Tracks real-time operations and resource utilization for a specific vessel visit.
 */
export interface IVVEPersistence {
    /** * Unique identifier for the execution record.
     * Follows the VVN pattern (e.g., Visit-XXXX-NNN).
     */
    domainId: string;

    /** * Reference to the original Vessel Visit Notification (VVN).
     */
    vvnId: string;

    /** * Reference to the specific individual operation plan item (PN-XXXX).
     */
    operationPlanId: string;

    /** * Reference to the parent operation plan aggregate root (OPL-XXXXXXXX).
     */
    parentOperationPlanId: string;

    /** * Identifier of the vessel currently under execution.
     */
    vesselId: string;

    /** * Actual timestamp of the vessel's arrival at the port.
     */
    actualArrivalTime: Date;

    /** * Actual timestamp when the vessel moored at the dock.
     */
    actualBerthTime?: Date;

    /** * Actual timestamp when the vessel left the mooring.
     */
    actualUnberthTime?: Date;

    /** * Actual timestamp of the vessel's departure from the port area.
     */
    actualDepartureTime?: Date;

    /** * The specific dock used for the execution.
     */
    actualDockId: string;

    /** * The specific crane resource used during the operation.
     */
    actualCraneId: string;

    /** * The storage area or zone where cargo was handled.
     */
    actualStorageId?: string;

    /** * List of staff identifiers who effectively participated in the execution.
     */
    actualStaffIds: string[];

    /** * Current lifecycle status of the execution (e.g., "IN_PROGRESS", "COMPLETED", "SUSPENDED").
     */
    status: string;

    /** * Automatic or manual notes regarding deviations from the original plan (e.g., dock discrepancy).
     */
    discrepanciesNote?: string;

    /** * Audit Metadata for full traceability of the execution lifecycle.
     */
    audit: {
        /** Timestamp of record creation. */
        createdAt: Date;
        /** User identifier (e.g., email) who created the execution record. */
        createdBy: string;
        /** Timestamp of the last update to the execution record. */
        updatedAt?: Date;
        /** User identifier who last modified the record. */
        updatedBy?: string;
        /** Contextual reason for updates or discrepancy logs. */
        reason?: string;
    };

    /** * List of executed operations associated with this VVE.
     * Each object represents either a planned or unplanned operation executed during this vessel visit.
     */
    executedOperations?: {
        /** Optional reference to the original operation plan ID if it was planned. */
        operationPlanId?: string;
        /** Actual dock used for this executed operation. */
        dockId: string;
        /** Actual crane used for this executed operation. */
        craneId: string;
        /** Optional storage area used for this executed operation. */
        storageId?: string;
        /** List of staff identifiers who executed this operation. */
        staffIds: string[];
        /** Optional notes about the execution. */
        executionNotes?: string;
        /** Flag indicating if this operation was unplanned (true) or planned (false). */
        isUnplanned: boolean;
    }[];
}
