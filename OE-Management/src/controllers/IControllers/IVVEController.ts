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
}
