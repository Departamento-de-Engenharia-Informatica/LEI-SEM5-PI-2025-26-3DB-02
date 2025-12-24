/**
 * Interface representing the persistence schema for an individual Operation Plan Item.
 * This corresponds to a single vessel's schedule within a larger daily plan.
 */
export interface IOperationPlanPersistence {
    /** Internal database identifier (e.g., MongoDB ObjectId or Custom PN-ID) */
    _id: string;
    /** Foreign key linking this item to the parent OperationPlans document (domainId) */
    parentOperationPlanId: string;
    /** The order of operation for the specific day (e.g., 1, 2, 3) */
    sequentialId: number;
    vesselId: string;
    dockId: string;
    craneId: string;
    storageId: string;
    staffIds: string[];
    startHour: number;
    endHour: number;
    arrivalHour: number;
    desiredDepartureHour: number;
    delayMinutes: number;
    /** Lifecycle status of the operation (e.g., "SCHEDULED", "COMPLETED") */
    status: string;
}