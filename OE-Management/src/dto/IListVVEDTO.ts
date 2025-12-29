/**
 * Data Transfer Object representing a Vessel Visit Execution (VVE) summary with metrics.
 *
 * This DTO is used for listing/search endpoints. It provides a lightweight view of a VVE
 * and includes calculated operational metrics required by US 4.1.10.
 *
 * Metrics are expressed in minutes and may be null when timestamps are missing.
 */
export interface IListVVEDTO {
    /** Unique identifier of the VVE (domain ID). */
    id: string;

    /** Identifier of the Vessel Visit Notification (VVN). */
    vvnId: string;

    /** Identifier of the vessel involved in the execution. */
    vesselId: string;

    /** Current execution status (e.g. IN_PROGRESS, COMPLETED). */
    status: string;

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

    /**
     * Waiting time for berthing, computed as:
     * actualBerthTime - actualArrivalTime.
     */
    waitingForBerthingMinutes?: number | null;

    /**
     * Berth occupancy time, computed as:
     * actualUnberthTime - actualBerthTime.
     */
    berthOccupancyMinutes?: number | null;

    /**
     * Total turnaround time, computed as:
     * actualDepartureTime - actualArrivalTime.
     */
    turnaroundMinutes?: number | null;

    /** Timestamp when the execution record was created. */
    createdAt: string;

    /** Timestamp of the last update, if any. */
    updatedAt?: string;
}
