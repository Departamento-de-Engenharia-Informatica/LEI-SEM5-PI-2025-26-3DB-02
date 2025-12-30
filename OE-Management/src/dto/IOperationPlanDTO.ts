/**
 * Operation Plan Data Transfer Object.
 * Represents a specific vessel's operational schedule within a daily plan.
 */
export interface IOperationPlanDTO {
    /** The unique domain identifier (e.g., PN-XXXX) */
    id: string;
    /** The execution order index for the day (e.g., 1, 2, 3) */
    sequentialId: number;
    /** * Unique identifier for the Vessel Visit Notification (VVN) */
    vvnId: string;
    /** Identifier of the vessel being serviced */
    vesselId: string;
    /** Identifier of the assigned dock */
    dockId: string;
    /** Identifier of the assigned crane resource */
    craneId: string;
    /** Identifier of the assigned storage area */
    storageId: string;
    /** List of staff identifiers assigned to this operation */
    staffIds: string[];
    /** Scheduled start time (hour offset from 00:00) */
    startHour: number;
    /** Scheduled completion time (hour offset) */
    endHour: number;
    /** Actual or estimated time of vessel arrival */
    arrivalHour: number;
    /** The time the vessel is expected or required to depart */
    desiredDepartureHour: number;
    /** Total calculated delay in minutes */
    delayMinutes: number;
    /** Current execution status (e.g., 'SCHEDULED', 'STARTED') */
    status: string;
}
