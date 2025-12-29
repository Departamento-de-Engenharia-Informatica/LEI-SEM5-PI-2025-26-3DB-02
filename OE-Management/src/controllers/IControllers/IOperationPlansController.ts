import { Request, Response, NextFunction } from 'express';

/**
 * Interface for the Operation Plans Controller.
 * Handles the logic for generating and saving daily operation plans.
 */
export default interface IOperationPlansController {

    /**
     * Generates a preview of the operation plans for a specific date and algorithm.
     * Usually calls the Planning API (C#) without persisting data to the database.
     * * @param req Express request containing date and algorithm in the body or query.
     * @param res Express response to return the plan DTO.
     * @param next Express next function for error handling.
     */
    generatePlans(req: Request, res: Response, next: NextFunction): Promise<any>;

    /**
     * Generates and saves the operation plans into the database.
     * It validates business rules (dates, algorithms) and persists the data.
     * * @param req Express request containing date and algorithm.
     * @param res Express response to return the saved plan or error message.
     * @param next Express next function for error handling.
     */
    savePlans(req: Request, res: Response, next: NextFunction): Promise<any>;

    /**
     * Retrieves resource utilization metrics for a specific resource within a date range.
     * @param req Express request containing resourceId, type, startDate, and endDate in query params.
     */
    getResourceUtilization(req: Request, res: Response, next: NextFunction): Promise<any>;

    /**
     * Lists operation plans filtered by date range.
     * @param req Express request with startDate and endDate in query parameters.
     * @param res Express response returning the list of plans or error.
     * @param next Express next function for error handling.
     */
    listOperationPlansByDate(req: Request, res: Response, next: NextFunction): Promise<any>;

    /**
     * Returns all operation plans regardless of date.
     * @param req Express request object.
     * @param res Express response returning all plans or error.
     * @param next Express next function for error handling.
     */
    listAllOperationPlans(req: Request, res: Response, next: NextFunction): Promise<any>;
    
    /**
     * Updates an existing operation plan for a given VVN ID.
     * Requires reasonForChange in the request body for audit purposes.
     * @param req Express request containing vvnId in params and update data in body.
     * @param res Express response returning the updated plan or error.
     * @param next Express next function for error handling.
     */
    updateOperationPlan(req: Request, res: Response, next: NextFunction): Promise<any>;
}