import { Request, Response, NextFunction } from 'express';
import { Inject, Service } from 'typedi';
import config from '../config';
import IVVEController from './IControllers/IVVEController';
import IVVEService from '../services/IServices/IVVEService';

@Service({ name: config.controllers.vve.name })
export default class VVEController implements IVVEController {

    constructor(
        @Inject(config.services.vve.name)
        private readonly vveService: IVVEService
    ) {}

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
                return res.status(400).json({ error: result.error });
            }

            return res.status(200).json(result.getValue());
        } catch (error) {
            return next(error);
        }
    }
}
