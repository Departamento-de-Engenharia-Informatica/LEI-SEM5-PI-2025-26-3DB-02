/**
 * Rotas de Operation Plans no OEM.
 * Nesta fase, apenas preview (sem persistência).
 */

import { Router } from 'express';
import { celebrateErrorHandler } from '../middlewares';
import { previewDailyPlanController } from '../../controllers/operationPlanController';
import { previewDailyPlanValidator } from '../../dataschema/operationPlanRequestSchema';

export default function operationPlanRoute(app: Router): void {
    const route = Router();
    app.use('/operation-plans', route);

    /**
     * @openapi
     * /operation-plans/preview-daily:
     *   post:
     *     summary: Gera um preview de plano diário via Planning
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
     *                 example: 2025-12-12
     *               algorithm:
     *                 type: string
     *                 example: heuristic
     *               auth:
     *                 type: string
     *                 example: operator@example.com
     *     responses:
     *       200:
     *         description: Plano diário calculado
     */
    route.post('/preview-daily', previewDailyPlanValidator, previewDailyPlanController);

    route.use(celebrateErrorHandler);
}

