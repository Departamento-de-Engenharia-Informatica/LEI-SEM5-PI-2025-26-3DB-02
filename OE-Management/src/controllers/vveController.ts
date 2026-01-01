import { Request, Response, NextFunction } from 'express';
import { Service, Inject, Container } from 'typedi';
import config from '../config';
import IVVEController from './IControllers/IVVEController';
import IVVEService from '../services/IServices/IVVEService';

@Service({ name: config.controllers.vve.name })
export default class VVEController implements IVVEController {

    /**
     * Parameterless constructor.
     * Decouples class instantiation from dependency resolution to prevent
     * circular dependency conflicts and "not a function" errors during the
     * application's bootstrap sequence.
     */
    constructor() {}

    /**
     * Lazy-loaded getter for the Vessel Visit Execution (VVE) Service.
     * * Instead of eager injection via the constructor, this property dynamically
     * resolves the IVVEService instance from the TypeDI Container at runtime
     * only when a method is explicitly called.
     * * Key Advantages:
     * 1. Dependency Stability: Ensures the service is only accessed after the
     * DI Container has finished registering all providers.
     * 2. Runtime Resolution: Bypasses initialization-time timing issues common
     * in complex Node.js/TypeScript environments.
     * 3. Memory Efficiency: References are held only when the service is
     * required by an active request.
     * * @returns {IVVEService} The service instance resolved from the container.
     * @private
     */
    private get vveService(): IVVEService {
        return Container.get(config.services.vve.name);
    }

    /**
     * POST /vve
     *
     * Creates a new Vessel Visit Execution (VVE).
     * This operation records the arrival of a vessel and initializes
     * its operational lifecycle within the port.
     *
     * @param req Request containing the VVE payload
     * @param res Response object
     * @param next Express middleware handler
     */
    public async createVVE(req: Request, res: Response, next: NextFunction) {
        try {
            const vveDTO = req.body;
            const userEmail = req.headers['authorization'] as string;

            if (!vveDTO?.vvnId || !vveDTO?.actualArrivalTime) {
                return res.status(400).json({
                    error: 'vvnId and actualArrivalTime are required.'
                });
            }

            const result = await this.vveService.createVVE(vveDTO, userEmail);

            if (result.isFailure) {
                return res.status(400).json({ error: result.error });
            }

            return res.status(201).json(result.getValue());
        } catch (error) {
            return next(error);
        }
    }

    /**
     * PATCH /vve/:id/berthing
     *
     * Updates an existing VVE with real berthing data such as
     * dock assignment and actual arrival timestamp.
     *
     * @param req Request containing the VVE ID and berthing information
     * @param res Response object
     * @param next Express middleware
     */
    public async recordBerthing(req: Request, res: Response, next: NextFunction) {
        try {
            const vveId = req.params.id;
            const { actualBerthTime, actualDockId } = req.body;
            const userEmail = req.headers['authorization'] as string;

            if (!actualBerthTime || !actualDockId) {
                return res.status(400).json({
                    error: 'actualBerthTime and actualDockId are required.'
                });
            }

            const result = await this.vveService.recordBerthing(
                vveId,
                new Date(actualBerthTime),
                actualDockId,
                userEmail
            );

            if (result.isFailure) {
                return res.status(400).json({ error: result.error });
            }

            return res.status(200).json(result.getValue());
        } catch (error) {
            return next(error);
        }
    }

    /**
     * GET /vve
     *
     * Retrieves all Vessel Visit Executions registered in the system.
     * Used for monitoring, reporting, and operational dashboards.
     *
     * @param req Express request
     * @param res Express response
     * @param next Express middleware
     */
    public async getAllVVEs(req: Request, res: Response, next: NextFunction) {
        try {
            const result = await this.vveService.getAllVVEs();

            if (result.isFailure) {
                if (result.error === "No vessel visit executions found.") {
                    return res.status(200).json({
                        alert: result.error,
                    });
                }
                
                return res.status(400).json({ error: result.error });
            }

            return res.status(200).json(result.getValue());
        } catch (error) {
            return next(error);
        }
    }

    /**
     * Mark a Vessel Visit Execution (VVE) as Completed.
     * * This endpoint closes the operational lifecycle of a vessel visit.
     * It records the final timestamps (unberthing and departure) and updates the status to COMPLETED.
     * * Validation Rules:
     * - Both unberth and departure times must be provided.
     * - All associated cargo operations must be finished (handled by the service layer).
     * - Departure time must be chronologically after unberth time.
     * * @param req Express Request object containing VVE ID in params and timestamps in body.
     * @param res Express Response object.
     * @param next Express NextFunction for error handling.
     */
    public async completeVVE(req: Request, res: Response, next: NextFunction) {
        try {
            const vveId = req.params.id; // The unique execution ID (e.g., Visit-ULCV-003-EXE-01)
            const { actualUnberthTime, actualDepartureTime } = req.body;

            // Authorization header typically contains the user identifier/email
            const userEmail = req.headers['authorization'] as string;

            // 1. Basic validation: Ensure required fields are present
            if (!actualUnberthTime || !actualDepartureTime) {
                return res.status(400).json({
                    error: "Unberth and Departure times are mandatory to close the visit lifecycle."
                });
            }

            // 2. Delegate business logic and persistence to the service layer
            const result = await this.vveService.completeVVE(
                vveId,
                new Date(actualUnberthTime),
                new Date(actualDepartureTime),
                userEmail
            );

            // 3. Handle domain or validation failures (e.g., pending tasks or chronological errors)
            if (result.isFailure) {
                return res.status(400).json({ error: result.error });
            }

            // 4. Return the updated and locked VVE record
            return res.status(200).json(result.getValue());
        } catch (e) {
            // Pass unexpected errors to the global error handler
            return next(e);
        }
    }

    /**
     * GET /vves/search
     *
     * Searches Vessel Visit Executions (VVEs) using optional filters and returns
     * a list including calculated metrics required by US 4.1.10.
     *
     * Supported query params:
     * - from: ISO date/time lower bound (inclusive), applied to actualArrivalTime
     * - to: ISO date/time upper bound (inclusive), applied to actualArrivalTime
     * - vesselId: filter by vessel identifier
     * - status: filter by execution status (e.g. IN_PROGRESS, COMPLETED)
     *
     * @param req Express request with query params
     * @param res Express response
     * @param next Express middleware
     */
    public async searchVVEs(req: Request, res: Response, next: NextFunction) {
        try {
            const { from, to, vesselId, status } = req.query;

            const fromDate = typeof from === 'string' ? new Date(from) : undefined;
            const toDate = typeof to === 'string' ? new Date(to) : undefined;

            // 1. Validate date formats
            if (fromDate && isNaN(fromDate.getTime())) {
                return res.status(400).json({ error: "Invalid 'from' date format." });
            }
            if (toDate && isNaN(toDate.getTime())) {
                return res.status(400).json({ error: "Invalid 'to' date format." });
            }

            // 2. NEW VALIDATION: Check chronological order (US 4.1.10)
            if (fromDate && toDate && fromDate > toDate) {
                return res.status(400).json({
                    error: "The 'from' date cannot be later than the 'to' date."
                });
            }

            const result = await this.vveService.searchVVEs({
                from: fromDate,
                to: toDate,
                vesselId: typeof vesselId === 'string' ? vesselId : undefined,
                status: typeof status === 'string' ? status : undefined
            });

            if (result.isFailure) {
                if (result.error === "No vessel visit executions found.") {
                    return res.status(200).json({ alert: result.error });
                }
                return res.status(400).json({ error: result.error });
            }

            return res.status(200).json(result.getValue());
        } catch (error) {
            return next(error);
        }
    }

    /**
     * GET /vve/:id/parent-operation-plan
     *
     * Retrieves the parent Operation Plan associated with a given
     * Vessel Visit Execution (VVE).
     *
     * @param req Express request containing VVE ID in params
     * @param res Express response
     * @param next Express middleware
     */
    public async getParentOperationPlanFromVVE(
        req: Request,
        res: Response,
        next: NextFunction
    ) {
        try {
            const vveId = req.params.id;

            if (!vveId) {
                return res.status(400).json({
                    error: "VVE id is required."
                });
            }

            const result = await this.vveService.getParentOperationPlanFromVVE(vveId);

            if (result.isFailure) {
                return res.status(404).json({
                    error: result.error
                });
            }

            return res.status(200).json(result.getValue());
        } catch (error) {
            return next(error);
        }
    }
    /**
     * POST /vves/:id/executed-operations
     *
     * Adds an Executed Operation to a Vessel Visit Execution (VVE).
     * The operation can be:
     * - Planned: linked to an existing Operation Plan
     * - Unplanned: created ad-hoc when no plan exists
     *
     * @param req Express request
     * @param res Express response
     * @param next Express middleware
     */
    public async addExecutedOperation(
        req: Request,
        res: Response,
        next: NextFunction
    ) {
        try {
            const vveId = req.params.id;
            const {
                operationPlanId,
                overrides,
                unplannedData
            } = req.body;

            const userEmail = req.headers['authorization'] as string;

            if (!vveId) {
                return res.status(400).json({
                    error: "VVE id is required."
                });
            }

            // At least one execution source must exist
            if (!operationPlanId && !unplannedData) {
                return res.status(400).json({
                    error: "Either operationPlanId or unplannedData must be provided."
                });
            }

            const result = await this.vveService.addExecutedOperationToVVE(
                vveId,
                operationPlanId,
                overrides,
                unplannedData,
                userEmail
            );

            if (result.isFailure) {
                return res.status(400).json({
                    error: result.error
                });
            }

            return res.status(200).json(result.getValue());
        } catch (error) {
            return next(error);
        }
    }


}
