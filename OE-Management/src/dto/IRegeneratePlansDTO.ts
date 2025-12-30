import { IOperationPlansDTO } from "./IOperationPlansDTO";
import { PlanningAlgorithm } from "../domain/operationPlan/PlanningAlgorithm";

/**
 * DTO used to request regeneration of all Operation Plans for a given day.
 * * The client provides:
 * - date (required)
 * - algorithm (optional), can be a concrete algorithm or "auto"
 * * If algorithm is omitted, the system assumes "auto".
 */
export interface IRegeneratePlansRequestDTO {
    /**
     * Target day for regeneration in ISO format (YYYY-MM-DD).
     * Must be today or a future date, validation is enforced by the backend.
     */
    date: string;

    /**
     * Scheduling algorithm to use.
     * If "auto", OEM will call the Planning /daily endpoint and persist the effective
     * algorithm chosen by Planning (e.g., "daily" or "multiple_resources").
     * If omitted, defaults to "auto".
     */
    algorithm?: PlanningAlgorithm;
}

/**
 * DTO returned after successfully regenerating the Operation Plans for a day.
 * Existing plans for that date are overwritten, and the response includes the
 * newly persisted aggregate for traceability.
 */
export interface IRegeneratePlansResponseDTO {
    /**
     * Human readable message describing the outcome of the regeneration request.
     */
    message: string;

    /**
     * The regenerated Operation Plans aggregate as stored in the OEM database.
     * Contains metadata such as creation date, author, and the effective algorithm used.
     */
    operationPlans: IOperationPlansDTO;
}
