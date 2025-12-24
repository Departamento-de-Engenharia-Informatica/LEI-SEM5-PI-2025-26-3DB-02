import { Result } from "../../core/logic/Result";
import { IOperationPlansDTO } from "../../dto/IOperationPlansDTO";
import { PlanningAlgorithm } from "../../domain/operationPlan/PlanningAlgorithm";

/**
 * Service interface for managing Operation Plans.
 * Coordinates the communication between the external Planning API and the internal OEM database.
 */
export default interface IOperationPlansService {
    /**
     * Generates operation plans by calling the external Planning API.
     * This corresponds to the "Preview" or "Preview" step in the Single Page Application (SPA).
     * * @param date - Target date for planning in YYYY-MM-DD format.
     * @param algorithm - The specific algorithm logic to be applied.
     * @returns A Result object containing the DTO of the generated plans.
     */
    generateDailyPlans(date: string, algorithm: PlanningAlgorithm): Promise<Result<IOperationPlansDTO>>;

    /**
     * Persists confirmed operation plans into the OEM module database.
     * This converts the DTO back into a domain aggregate and saves it via the repository.
     * * @param plansDTO - The plan data transfer object to be saved.
     * @returns A Result object containing the successfully saved DTO.
     */
    saveOperationPlans(plansDTO: IOperationPlansDTO): Promise<Result<IOperationPlansDTO>>;
}