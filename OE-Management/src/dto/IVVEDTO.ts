/**
 * Data Transfer Object representing a Vessel Visit Execution (VVE).
 *
 * This DTO is used for API responses and reflects the full execution
 * state of a vessel visit, including operational timestamps, assigned
 * resources, and audit metadata.
 */
export interface IVVEDTO {

    /** Unique identifier of the VVE (domain ID). */
    id: string;

    /** Identifier of the Vessel Visit (VVN). */
    vvnId: string;

    /** Identifier of the vessel involved in the execution. */
    vesselId: string;

    /** Identifier of the related Operation Plan. */
    operationPlanId: string;

    /** Identifier of the parent Operation Plan aggregate. */
    parentOperationPlanId: string;

    /** Timestamp when the vessel actually arrived. */
    actualArrivalTime: string;

    /** Timestamp when the vessel was berthed. */
    actualBerthTime?: string;

    /** Timestamp when the vessel departed the berth. */
    actualUnberthTime?: string;

    /** Timestamp when the vessel departed the port. */
    actualDepartureTime?: string;

    /** Identifier of the dock where the vessel was handled. */
    actualDockId: string;

    /** Identifier of the crane used for the operation. */
    actualCraneId: string;

    /** Identifier of the storage or yard area used. */
    actualStorageId?: string;

    /** Identifiers of staff members assigned to the operation. */
    actualStaffIds: string[];

    /** Current execution status (e.g. IN_PROGRESS, COMPLETED). */
    status: string;

    /** Optional note describing deviations or operational issues. */
    discrepanciesNote?: string;

    /** User or system that created the record. */
    createdBy: string;

    /** Timestamp when the execution record was created. */
    createdAt: string;

    /** Timestamp of the last update, if any. */
    updatedAt?: string;

    /** User that last updated the record, if any. */
    updatedBy?: string;

    /** Reason for the last update or modification. */
    reason?: string;

    /**
     * Executed operations recorded for this execution.
     * Derived from planned operations and can include unplanned ones.
     */
    executedOperations?: Array<{
        /** The planned operationPlanId, undefined if unplanned. */
        operationPlanId?: string;

        dockId: string;
        craneId: string;
        storageId?: string;
        staffIds?: string[];

        startHour?: number;
        endHour?: number;
        arrivalHour?: number;
        desiredDepartureHour?: number;
        delayMinutes?: number;

        executionNotes?: string;
        isUnplanned: boolean;
    }>;
}
