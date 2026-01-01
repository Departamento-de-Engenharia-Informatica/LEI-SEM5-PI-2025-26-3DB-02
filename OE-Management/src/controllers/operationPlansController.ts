import { Request, Response, NextFunction } from 'express';
import { Service, Container } from 'typedi';
import { ALLOWED_ALGORITHMS } from '../domain/operationPlan/PlanningAlgorithm';
import { PlanningAlgorithm } from '../domain/operationPlan/PlanningAlgorithm';
import config from '../config';
import IOperationPlansController from './IControllers/IOperationPlansController';
import {IOperationPlansService} from '../services/IServices/IOperationPlansService';

@Service({ name: config.controllers.operationPlans.name })
export default class OperationPlansController implements IOperationPlansController {

    /**
     * Parameterless constructor.
     * Decouples the class instantiation from its dependencies to prevent
     * initialization order issues and circular dependency loops during startup.
     */
    constructor() {}

    /**
     * Lazy loaded getter for the Operation Plans Service.
     * Instead of traditional constructor injection, this property resolves the
     * service instance from the TypeDI Container on demand at runtime.
     * Benefits:
     * 1. Resilience: prevents undefined errors if the service is accessed
     * before the container is fully loaded.
     * 2. Circularity: safely handles dependencies that may point back to
     * this controller or its related repos.
     * 3. Scope safety: ensures a fresh and valid instance is retrieved
     * per execution context.
     */
    private get operationPlansService(): IOperationPlansService {
        return Container.get(config.services.operationPlans.name);
    }

    /**
     * Handles the generation of operation plans for preview.
     * Allows the user to choose an explicit algorithm or the "auto" option.
     * If algorithm is omitted, it defaults to "auto".
     */
    public async generatePlans(req: Request, res: Response, next: NextFunction) {
        try {
            const { date } = req.body;
            const algorithm: PlanningAlgorithm = (req.body?.algorithm ?? 'auto') as PlanningAlgorithm;

            // 1. Algorithm validation with explicit error message
            if (!ALLOWED_ALGORITHMS.includes(algorithm)) {
                return res.status(400).json({
                    error: `Invalid algorithm '${algorithm}'. Allowed: ${ALLOWED_ALGORITHMS.join(', ')}`
                });
            }

            // Create date object forced to local midnight
            const planDate = new Date(`${date}T00:00:00`);

            const today = new Date();
            today.setHours(0, 0, 0, 0);

            // 2. Date validation: only allow today or future dates
            if (planDate < today) {
                return res.status(400).json({
                    error: `Invalid date. ${date} is in the past. Please select today or a future date.`
                });
            }

            const userEmail = (req as any).currentUser?.email || 'unknown@email.com';

            const result = await this.operationPlansService.generateDailyPlans(
                date,
                algorithm,
                userEmail
            );

            if (result.isFailure) {
                const errorMessage =
                    result.errorValue ||
                    (result as any).error ||
                    'An operation plan already exists for this date and algorithm.';

                return res.status(409).json({
                    error: 'Conflict',
                    message: errorMessage
                });
            }

            return res.status(200).json(result.getValue());
        } catch (e: any) {
            // Handle MongoDB duplicate key error (Conflict)
            if (e?.code === 11000 || (e?.message && e.message.includes('11000'))) {
                return res.status(409).json({
                    error: 'Conflict',
                    message: 'An operation plan already exists for this date and algorithm.'
                });
            }
            next(e);
        }
    }

    /**
     * Handles the persistence of generated operation plans.
     * Allows the user to choose an explicit algorithm or the "auto" option.
     * If algorithm is omitted, it defaults to "auto".
     */
    public async savePlans(req: Request, res: Response, next: NextFunction) {
        try {
            const { date } = req.body;
            const algorithm: PlanningAlgorithm = (req.body?.algorithm ?? 'auto') as PlanningAlgorithm;

            // 1. Algorithm validation with explicit error message
            if (!ALLOWED_ALGORITHMS.includes(algorithm)) {
                return res.status(400).json({
                    error: `Invalid algorithm '${algorithm}'. Allowed: ${ALLOWED_ALGORITHMS.join(', ')}`
                });
            }

            const planDate = new Date(`${date}T00:00:00`);

            const today = new Date();
            today.setHours(0, 0, 0, 0);

            // 2. Date validation: only allow today or future dates
            if (planDate < today) {
                return res.status(400).json({
                    error: `Invalid date. ${date} is in the past. Please select today or a future date.`
                });
            }

            const userEmail = (req as any).currentUser?.email || 'unknown@port.com';

            const result = await this.operationPlansService.saveOperationPlansFromPlanning(
                date,
                algorithm,
                userEmail
            );

            if (result.isFailure) {
                const errorMessage =
                    result.errorValue ||
                    (result as any).error ||
                    'An operation plan already exists for this date and algorithm.';

                return res.status(409).json({
                    error: 'Conflict',
                    message: errorMessage
                });
            }

            return res.status(201).json(result.getValue());
        } catch (e: any) {
            // Handle MongoDB duplicate key error (Conflict)
            if (e?.code === 11000) {
                return res.status(409).json({
                    error: 'Conflict',
                    message: 'An operation plan already exists for this date and algorithm.'
                });
            }
            next(e);
        }
    }

    /**
     * Handles the HTTP request for resource utilization metrics.
     * Extracts query parameters and returns the aggregated workload data.
     */
    public async getResourceUtilization(req: Request, res: Response, next: NextFunction) {
        try {
            // Extract query parameters from the request URL
            const { resourceId, type, startDate, endDate } = req.query;

            // Delegate the calculation to the service layer
            const result = await this.operationPlansService.getResourceUtilization(
                resourceId as string,
                type as any, // Cast to 'crane' | 'dock' | 'staff'
                startDate as string,
                endDate as string
            );

            // Return a 400 Bad Request if validation or service logic fails
            if (result.isFailure) {
                const message = result.errorValue || (result as any).error || 'Validation failed';
                return res.status(400).json({
                    error: message
                });
            }

            // Return the utilization DTO with a 200 OK status
            const utilizationDTO = result.getValue();
            return res.status(200).json(utilizationDTO);

        } catch (e) {
            // Pass any unexpected errors to the global error handler middleware
            return next(e);
        }
    }

    /**
     * Lists operation plans filtered by date range.
     */
    public async listOperationPlansByDate(req: Request, res: Response, next: NextFunction) {
        try {
            const { startDate, endDate } = req.query;

            if (!startDate || !endDate) {
                return res.status(400).json({ error: 'startDate and endDate are required' });
            }

            const start = new Date(startDate as string);
            const end = new Date(endDate as string);

            if (isNaN(start.getTime()) || isNaN(end.getTime())) {
                return res.status(400).json({ error: 'Invalid date format, use YYYY-MM-DD' });
            }

            const result = await this.operationPlansService.listOperationPlans(start, end);

            if (result.isFailure) {
                return res.status(400).json({ error: result.errorValue || (result as any).error });
            }

            return res.status(200).json(result.getValue());
        } catch (e) {
            next(e);
        }
    }

    /**
     * Returns all operation plans regardless of date.
     */
    public async listAllOperationPlans(req: Request, res: Response, next: NextFunction) {
        try {
            const result = await this.operationPlansService.listAllOperationPlans();

            if (result.isFailure) {
                return res.status(500).json({ error: result.errorValue || (result as any).error });
            }

            return res.status(200).json(result.getValue());
        } catch (e) {
            next(e);
        }
    }

    public async updateOperationPlan(
        req: Request,
        res: Response,
        next: NextFunction
    ) {
        try {
            const { operationalPlanId, vvnId } = req.params;
            const { reasonForChange, ...changes } = req.body;

            // Replace with real auth extraction later
            const author = req.headers['x-user-email'] as string || 'unknown';

            console.log('=== Incoming Request ===');
            console.log('Operational Plan ID:', operationalPlanId);
            console.log('VVN ID:', vvnId);
            console.log('Reason for Change:', reasonForChange);
            console.log('Changes:', JSON.stringify(changes, null, 2));
            console.log('Author:', author);

            if (!operationalPlanId) {
                return res.status(400).json({ error: 'Operational Plan ID is required' });
            }

            if (!vvnId) {
                return res.status(400).json({ error: 'VVN ID is required' });
            }

            if (!reasonForChange || reasonForChange.trim() === '') {
                return res.status(400).json({
                    error: 'A reason for change is required for audit purposes'
                });
            }

            if (!changes || Object.keys(changes).length === 0) {
                return res.status(400).json({
                    error: 'No changes provided'
                });
            }

            const result = await this.operationPlansService.updateOperationPlan(
                operationalPlanId,
                vvnId,
                changes,
                reasonForChange,
                author
            );

            console.log('=== Existing Items for VVN ===');
            console.log(JSON.stringify(result, null, 2));

            if (result.isFailure) {
                return res.status(409).json({
                    error: 'Update conflict',
                    message: result.errorValue
                });
            }

            return res.status(200).json(result.getValue());
        } catch (e) {
            next(e);
        }
    }

    /**
     * Lists VVNs that do not yet have an Operation Plan for the selected day.
     */
    public async listMissingPlans(req: Request, res: Response, next: NextFunction) {
        try {
            const { date } = req.query;

            if (!date) {
                return res.status(400).json({ error: 'date is required (YYYY-MM-DD)' });
            }

            const userEmail = (req as any).currentUser?.email || 'unknown@port.com';

            const result = await this.operationPlansService.getMissingPlanVVNs(String(date), userEmail);

            if (result.isFailure) {
                return res.status(400).json({ error: result.errorValue || (result as any).error });
            }

            return res.status(200).json(result.getValue());
        } catch (e) {
            next(e);
        }
    }

    /**
     * Regenerates all Operation Plans for a given day.
     * * Overwrites any existing plans for that day.
     * * Allows the operator to select a concrete algorithm or "auto".
     * * If algorithm is missing, defaults to "auto".
     */
    public async regeneratePlans(req: Request, res: Response, next: NextFunction) {
        try {
            const { date, algorithm } = req.body;

            if (!date) {
                return res.status(400).json({ error: "date is required" });
            }

            // Algorithm validation, allow undefined, default is handled in service
            if (algorithm && !ALLOWED_ALGORITHMS.includes(algorithm)) {
                return res.status(400).json({
                    error: `Invalid algorithm '${algorithm}'. Allowed: ${ALLOWED_ALGORITHMS.join(', ')}`
                });
            }

            const planDate = new Date(`${date}T00:00:00`);

            const today = new Date();
            today.setHours(0, 0, 0, 0);

            // Date validation: Only allow today or future dates
            if (planDate < today) {
                return res.status(400).json({
                    error: `Invalid date. ${date} is in the past. Please select today or a future date.`
                });
            }

            const userEmail = (req as any).currentUser?.email || "unknown@port.com";

            const result = await this.operationPlansService.regeneratePlans(
                { date, algorithm },
                userEmail
            );

            if (result.isFailure) {
                return res.status(400).json({ error: result.errorValue || result.error });
            }

            return res.status(200).json(result.getValue());
        } catch (e) {
            next(e);
        }
    }

}
