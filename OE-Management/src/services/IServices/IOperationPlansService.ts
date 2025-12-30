import { Result } from "../../core/logic/Result";
import { IOperationPlansDTO } from "../../dto/IOperationPlansDTO";
import { IOperationPlanDTO } from "../../dto/IOperationPlanDTO";
import { IResourceUtilizationDTO } from "../../dto/IResourceUtilizationDTO";
import { PlanningAlgorithm } from "../../domain/operationPlan/PlanningAlgorithm";
import { IMissingPlanVVNDTO } from "../../dto/IMissingPlanVVNDTO";
import { IRegeneratePlansRequestDTO, IRegeneratePlansResponseDTO } from "../../dto/IRegeneratePlansDTO";

/**
 * Service interface for managing Operation Plans.
 * Coordinates the communication between the external Planning API and the internal OEM database.
 */
export default interface IOperationPlansService {
    /**
     * Generates operation plans by calling the external Planning API for preview purposes.
     */
    generateDailyPlans(
        date: string,
        algorithm: PlanningAlgorithm,
        authToken: string
    ): Promise<Result<IOperationPlansDTO>>;

    /**
     * Persists operation plans into the OEM database.
     */
    saveOperationPlans(plansDTO: IOperationPlansDTO): Promise<Result<IOperationPlansDTO>>;

    /**
     * Generates and immediately persists plans from the external Planning API.
     */
    saveOperationPlansFromPlanning(
        date: string,
        algorithm: PlanningAlgorithm,
        userEmail: string
    ): Promise<Result<IOperationPlansDTO>>;

    /**
     * Analyzes resource utilization metrics across a specific date range.
     */
    getResourceUtilization(
        resourceId: string,
        resourceType: "crane" | "dock" | "staff",
        startDate: string,
        endDate: string
    ): Promise<Result<IResourceUtilizationDTO>>;

    /**
     * Retrieves all operation plans in the database, regardless of date.
     */
    listAllOperationPlans(): Promise<Result<IOperationPlansDTO[]>>;

    /**
     * Returns a list of operation plans in the given date range.
     */
    listOperationPlans(startDate: Date, endDate: Date): Promise<Result<IOperationPlansDTO[]>>;

    /**
     * Updates an existing operation plan item inside a given OperationPlans aggregate.
     * Requires a reason for change for audit purposes.
     */
    updateOperationPlan(
        operationalPlanId: string,
        vvnId: string,
        changes: Partial<IOperationPlanDTO>,
        reasonForChange: string,
        author: string
    ): Promise<Result<IOperationPlanDTO>>;

    /**
     * Lists VVNs of a given day that do not have an Operation Plan in OEM.
     * Used by US 4.1.5.
     */
    getMissingPlanVVNs(date: string, userEmail: string): Promise<Result<IMissingPlanVVNDTO[]>>;

    /**
     * Regenerates all Operation Plans for a given day.
     * Overwrites any existing plans for that day.
     * The request supports explicit algorithms plus the "auto" option.
     * When "auto" is used, the Planning /daily endpoint applies its selection policy,
     * and OEM persists the effective algorithm chosen for traceability.
     */
    regeneratePlans(
        req: IRegeneratePlansRequestDTO,
        userEmail: string
    ): Promise<Result<IRegeneratePlansResponseDTO>>;
}
