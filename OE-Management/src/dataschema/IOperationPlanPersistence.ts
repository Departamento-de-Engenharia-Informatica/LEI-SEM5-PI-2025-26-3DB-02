/**
 * Interface representing the persistence schema for an individual Operation Plan Item.
 * This corresponds to a single vessel's schedule within a larger daily plan (Aggregate).
 */
export interface IOperationPlanPersistence {
    /** * Internal database identifier.
     * Usually maps to the MongoDB ObjectId or the custom PN-XXXX domain ID.
     */
    _id: string;

    /** * Foreign key linking this item to the parent OperationPlans document.
     * Maps to the parent's domainId (OPL-XXXXXXXX).
     */
    parentOperationPlanId: string;

    /** * The order of execution for the vessel operation on the specific day (e.g., 1, 2, 3).
     */
    sequentialId: number;

    /** * Unique identifier for the Vessel Visit Notification (VVN).
     * Resolved from the external Port Management API to link the plan to a specific port visit.
     */
    vvnId: string;

    /** * Name or identifier of the vessel assigned to this operation.
     */
    vesselId: string;

    /** * Identifier of the dock where the vessel will be moored.
     */
    dockId: string;

    /** * Identifier of the crane resource assigned to service the vessel.
     */
    craneId: string;

    /** * Identifier of the storage area or yard zone for the cargo.
     */
    storageId: string;

    /** * List of staff member identifiers assigned to this specific operation.
     */
    staffIds: string[];

    /** * Scheduled start hour for the operation (offset from 00:00).
     */
    startHour: number;

    /** * Scheduled end hour for the operation (offset from 00:00).
     */
    endHour: number;

    /** * Expected hour of the vessel's arrival at the port.
     */
    arrivalHour: number;

    /** * The target hour by which the vessel desires to depart.
     */
    desiredDepartureHour: number;

    /** * Total delay calculated for this operation in minutes.
     */
    delayMinutes: number;

    /** * Current lifecycle status of the operation (e.g., "SCHEDULED", "STARTED", "COMPLETED").
     */
    status: string;
}