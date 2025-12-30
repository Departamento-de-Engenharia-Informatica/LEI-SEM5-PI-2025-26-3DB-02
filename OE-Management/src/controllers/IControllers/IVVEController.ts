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
     * This operation updates the execution with the real berth and timestamp,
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
     * Searches Vessel Visit Executions (VVEs) using optional filters and returns
     * a list including calculated operational metrics required by US 4.1.10.
     *
     * This endpoint supports monitoring, reporting, and dashboards with filters such as:
     * - date range (from / to)
     * - vessel identifier
     * - execution status
     *
     * @param req Express request containing optional query filters
     * @param res Express response
     * @param next Express next middleware
     */
    searchVVEs(req: Request, res: Response, next: NextFunction): Promise<any>;
    

    /**
     * Marks a Vessel Visit Execution (VVE) as completed.
     *
     * This operation finalizes the execution lifecycle by registering the actual
     * unberthing and departure timestamps, and transitioning the status to COMPLETED.
     *
     * @param req Express request containing VVE ID and completion timestamps
     * @param res Express response
     * @param next Express next middleware
     */
    completeVVE(req: Request, res: Response, next: NextFunction): Promise<any>;

}
