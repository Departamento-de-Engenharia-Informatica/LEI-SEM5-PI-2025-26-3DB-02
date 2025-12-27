import {Router} from 'express';
import {Container} from 'typedi';
import IOperationPlansController from '../../controllers/IControllers/IOperationPlansController';
import config from '../../config';
import authMiddleware from '../../core/domain/AuthMiddleware';

export default (app: Router) => {
    const route = Router();
    app.use('/operation-plans', route);

    const ctrl = Container.get(
        config.controllers.operationPlans.name
    ) as IOperationPlansController;

    /**
     * POST /operation-plans/preview
     *
     * Triggers the generation of a daily operation plan using the Planning module.
     * This endpoint is responsible only for plan generation,
     * no persistence is performed at this stage.
     *
     * @openapi
     * /operation-plans/preview:
     *   post:
     *     summary: Generate a preview for a daily operation plans
     *     tags:
     *       - Operation Plans
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             type: object
     *             properties:
     *               date:
     *                 type: string
     *                 example: "2025-12-25"
     *               algorithm:
     *                 type: string
     *                 example: daily, heuristics or generic
     *     responses:
     *       200:
     *         description: Daily operation plan successfully generated
     */
    route.post('/preview',
        authMiddleware,
        (req, res, next)
            => ctrl.generatePlans(req, res, next)
    );

    /**
     * POST /operation-plans
     *
     * Persists one or more operation plans in the OEM system.
     * This endpoint assumes the plan has already been generated
     * and validated at the controller and service levels.
     *
     * @openapi
     * /operation-plans/save:
     *   post:
     *     summary: Persist validated operation plans in the OEM
     *     tags:
     *       - Operation Plans
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             type: object
     *             properties:
     *               date:
     *                 type: string
     *                 example: "2025-12-25"
     *               algorithm:
     *                 type: string
     *                 example: daily, heuristics or generic
     *     responses:
     *       200:
     *        description: Operation plan(s) successfully persisted
     */
    route.post('/save',
        authMiddleware,
        (req, res, next) => ctrl.savePlans(req, res, next));

    /**
     * GET /operation-plans/utilization
     *
     * Retrieves utilization metrics for a given operational resource.
     * This endpoint calculates how much a specific resource (e.g. crane,
     * dock or staff member) has been allocated during a given time interval.
     *
     * @openapi
     * /operation-plans/utilization:
     *   get:
     *     summary: Retrieve resource utilization metrics
     *     tags:
     *       - Operation Plans
     *     parameters:
     *       - in: query
     *         name: resourceId
     *         required: true
     *         schema:
     *           type: string
     *         description: Identifier of the resource to analyse
     *
     *       - in: query
     *         name: type
     *         required: true
     *         schema:
     *           type: string
     *           enum: [crane, dock, staff]
     *         description: Type of resource to analyse
     *
     *       - in: query
     *         name: startDate
     *         required: true
     *         schema:
     *           type: string
     *           format: date
     *         description: Start date of the analysis period (YYYY-MM-DD)
     *
     *       - in: query
     *         name: endDate
     *         required: true
     *         schema:
     *           type: string
     *           format: date
     *         description: End date of the analysis period (YYYY-MM-DD)
     *
     *     responses:
     *       200:
     *         description: Resource utilization successfully calculated
     *       400:
     *         description: Invalid or missing parameters
     *       500:
     *         description: Internal server error
     */
    route.get('/utilization',
        (req, res, next) => ctrl.getResourceUtilization(req, res, next)
    );
};