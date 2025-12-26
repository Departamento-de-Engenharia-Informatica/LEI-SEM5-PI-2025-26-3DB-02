import { Result } from "../../core/logic/Result";
import { IOperationPlansDTO } from "../../dto/IOperationPlansDTO";
import { IResourceUtilizationDTO } from "../../dto/IResourceUtilizationDTO";
import { PlanningAlgorithm } from "../../domain/operationPlan/PlanningAlgorithm";

/**
 * Service interface for managing Operation Plans.
 * Coordinates the communication between the external Planning API and the internal OEM database.
 */
export default interface IOperationPlansService {
    /**
     * Generates operation plans by calling the external Planning API for preview purposes.
     */
    generateDailyPlans(date: string, algorithm: PlanningAlgorithm, authToken: string): Promise<Result<IOperationPlansDTO>>;

    /**
     * Persists operation plans into the OEM database.
     */
    saveOperationPlans(plansDTO: IOperationPlansDTO): Promise<Result<IOperationPlansDTO>>;

    /**
     * Generates and immediately persists plans from the external Planning API.
     */
    saveOperationPlansFromPlanning(date: string, algorithm: PlanningAlgorithm, userEmail: string): Promise<Result<IOperationPlansDTO>>;

    /**
     * Analyzes resource utilization metrics across a specific date range.
     */
    getResourceUtilization(
        resourceId: string,
        resourceType: 'crane' | 'dock' | 'staff',
        startDate: string,
        endDate: string
    ): Promise<Result<IResourceUtilizationDTO>>;
}