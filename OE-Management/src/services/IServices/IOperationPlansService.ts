import { Result } from "../../core/logic/Result";
import { IOperationPlansDTO } from "../../dto/IOperationPlansDTO";
import { IOperationPlanDTO } from "../../dto/IOperationPlansDTO";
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

    /**
     * Retrieves all operation plans in the database, regardless of date.
     */
    listAllOperationPlans(): Promise<Result<IOperationPlansDTO[]>>;

    /**
     * Returns a list of operation plans in the given date range.
     * @param startDate The starting date.
     * @param endDate The ending date.
     */
    listOperationPlans(
        startDate: Date,
        endDate: Date
    ): Promise<Result<IOperationPlansDTO[]>>;
    
    /**
     * Updates an existing operation plan by its VVN ID.
     * Requires a reason for change for audit purposes and a partial DTO of updated fields.
     *
     * @param vvnId - The Vessel Visit Notification ID of the plan to update.
     * @param updateData - Partial DTO containing fields to update and reasonForChange.
     * @param author - User identifier (email or token) performing the update.
     * @returns A Result containing the updated OperationPlans DTO or an error.
     */
    updateOperationPlan(
        vvnId: string,
        updateData: Partial<IOperationPlanDTO>,
        author: string
    ): Promise<Result<IOperationPlanDTO>>;
}