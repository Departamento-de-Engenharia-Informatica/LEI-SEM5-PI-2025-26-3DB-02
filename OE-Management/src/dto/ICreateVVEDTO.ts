/**
 * Data Transfer Object used to create a new Vessel Visit Execution (VVE).
 *
 * This DTO is used when the operational system receives a notification that
 * a vessel has effectively arrived at the port and execution tracking should begin.
 *
 * It represents the minimal required input to initialize a VVE.
 */
export interface ICreateVVEDTO {

    /**
     * Identifier of the Vessel Visit (VVN).
     * This value links the execution record to the corresponding planning record.
     */
    vvnId: string;

    /**
     * Actual arrival timestamp of the vessel.
     * Must be provided in ISO 8601 format.
     */
    actualArrivalTime: string;
}
