import { IOperationPlanDTO } from "./IOperationPlanDTO";

/**
 * Operation Plans Aggregate Data Transfer Object.
 * Used for data exchange between the Planning API, Backend, and SPA (Frontend).
 */
export interface IOperationPlansDTO {
    /** The unique domain identifier (e.g., OPL-XXXXXXXX) */
    id: string;
    /** The target date for the operations in ISO string format (YYYY-MM-DD) */
    targetDay: string;
    /** Total accumulated delay minutes across all vessels in the plan */
    totalDelayMinutes: number;
    /** Total number of vessels successfully scheduled in this plan */
    scheduledVessels: number;
    /** The planning logic used (e.g., 'daily', 'heuristics', 'generic') */
    algorithm: string;

    /** * Simplified Audit Metadata for the Frontend
     * Identifies the user who initiated the plan generation.
     */
    createdBy: string;
    /** Timestamp of when the plan was persisted */
    createdAt: string;

    /** * List of vessel assignments
     * Array containing the individual schedules for each vessel.
     */
    plans: IOperationPlanDTO[];
    
    /** * Consolidated list of unique Vessel Visit Notification IDs (VVNIDs) involved in this plan.
     * This allows for high-level filtering and cross-referencing with the Port Management module.
     */
    vvnIds: string[];
    
    /** Optional warnings or constraints flagged by the planning engine */
    warnings?: string[];
}