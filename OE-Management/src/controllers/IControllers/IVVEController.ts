import { Request, Response, NextFunction } from 'express';

/**
 * Defines the contract for all Vessel Visit Execution (VVE) controllers.
 *
 * A VVE represents the operational execution of a vessel visit,
 * including arrival registration, berth allocation, and tracking.
 */
export default interface IVVEController {

    /**
     * Creates a new Vessel Visit Execution (VVE).
     *
     * This endpoint registers the arrival of a vessel at the port,
     * creating the initial execution record associated with a planned visit.
     *
     * @param req Express request containing the VVE payload
     * @param res Express response
     * @param next Express next middleware
     */
    createVVE(req: Request, res: Response, next: NextFunction): Promise<any>;

    /**
     * Records the actual berthing information for an existing VVE.
     *
     * Updates the execution with the real berth and timestamp,
     * allowing deviation tracking between planned and actual operations.
     *
     * @param req Express request containing berth data
     * @param res Express response
     * @param next Express next middleware
     */
    recordBerthing(req: Request, res: Response, next: NextFunction): Promise<any>;

    /**
     * Retrieves all registered Vessel Visit Executions.
     *
     * Used for monitoring, analytics, and operational overview.
     *
     * @param req Express request
     * @param res Express response
     * @param next Express next middleware
     */
    getAllVVEs(req: Request, res: Response, next: NextFunction): Promise<any>;

    /**
     * Searches Vessel Visit Executions (VVEs) using optional filters
     * and returns a list including calculated operational metrics.
     *
     * Supported query params:
     * - from: ISO date/time lower bound (inclusive), applied to actualArrivalTime
     * - to: ISO date/time upper bound (inclusive), applied to actualArrivalTime
     * - vesselId: filter by vessel identifier
     * - status: filter by execution status (e.g., IN_PROGRESS, COMPLETED)
     *
     * @param req Express request containing optional query filters
     * @param res Express response
     * @param next Express next middleware
     */
    searchVVEs(req: Request, res: Response, next: NextFunction): Promise<any>;

    /**
     * Marks a Vessel Visit Execution (VVE) as completed.
     *
     * Finalizes the execution lifecycle by registering the actual
     * unberthing and departure timestamps, transitioning status to COMPLETED.
     *
     * @param req Express request containing VVE ID and completion timestamps
     * @param res Express response
     * @param next Express next middleware
     */
    completeVVE(req: Request, res: Response, next: NextFunction): Promise<any>;

    /**
     * Retrieves the parent Operation Plan associated with a given VVE.
     *
     * @param req Express request containing VVE ID in params
     * @param res Express response
     * @param next Express middleware
     */
    getParentOperationPlanFromVVE(req: Request, res: Response, next: NextFunction): Promise<any>;

    /**
     * Adds an executed operation to a Vessel Visit Execution (VVE).
     * Can be either:
     * - Planned: linked to an existing operation plan
     * - Unplanned: ad-hoc when no plan exists
     *
     * @param req Express request containing executed operation data
     * @param res Express response
     * @param next Express middleware
     */
    addExecutedOperation(req: Request, res: Response, next: NextFunction): Promise<any>;
}
