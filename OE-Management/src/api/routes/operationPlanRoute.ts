import { Router } from 'express';
import { Container } from 'typedi';
import IOperationPlansController from '../../controllers/IControllers/IOperationPlansController';
import config from '../../config';
import authMiddleware from '../../core/domain/AuthMiddleware';

const route = Router();

export default (app: Router) => {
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
     *                 example: daily, heuristic or generic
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
     *                 example: daily, heuristic or generic
     *     responses:
     *       200:
     *        description: Operation plan(s) successfully persisted
     */
    route.post('/save',
        (req, res, next) => ctrl.savePlans(req, res, next));
};