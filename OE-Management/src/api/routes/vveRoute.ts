import {Router} from 'express';
import {Container} from 'typedi';
import IVVEController from '../../controllers/IControllers/IVVEController';
import config from '../../config';
import authMiddleware from '../../core/domain/AuthMiddleware';

export default (app: Router) => {
    const route = Router();
    app.use('/vves', route);

    const ctrl = Container.get(
        config.controllers.vve.name
    ) as IVVEController;

    /**
     * POST /vves/create
     *
     * Creates a new Vessel Visit Execution (VVE).
     * This endpoint initializes the operational execution of a vessel visit,
     * linking it to a previously generated operation plan.
     *
     * @openapi
     * /vves/create:
     *   post:
     *     summary: Create a new Vessel Visit Execution
     *     tags:
     *       - Vessel Visit Execution
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             type: object
     *             properties:
     *               vvnId:
     *                 type: string
     *                 example: "Visit-XXX-TTT"
     *               actualArrivalTime:
     *                 type: string
     *                 format: date-time
     *                 example: "2025-12-25T08:30:00Z"
     *     responses:
     *       201:
     *         description: Vessel Visit Execution successfully created
     *       400:
     *         description: Invalid input data
     *       401:
     *         description: Unauthorized
     */
    route.post('/create',
        authMiddleware,
        (req, res, next) => ctrl.createVVE(req, res, next)
    );

    /**
     * PATCH /vves/:id/berthing
     *
     * Updates the berthing information of an existing Vessel Visit Execution.
     * Used when the vessel effectively arrives at the port and is assigned to a berth.
     *
     * @openapi
     * /vves/{id}/berthing:
     *   patch:
     *     summary: Register vessel berthing information
     *     tags:
     *       - Vessel Visit Execution
     *     parameters:
     *       - in: path
     *         name: id
     *         required: true
     *         description: Identifier of the Vessel Visit Execution
     *         schema:
     *           type: string
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             type: object
     *             properties:
     *               actualDockId:
     *                 type: string
     *                 example: "Dock-XXX-000"
     *               actualBerthTime:
     *                 type: string
     *                 format: date-time
     *                 example: "2025-12-25T08:30:00Z"
     *     responses:
     *       200:
     *         description: Berthing information successfully updated
     *       404:
     *         description: Vessel visit not found
     *       400:
     *         description: Invalid request payload
     */
    route.patch(
        '/:id/berthing',
        authMiddleware,
        (req, res, next) => ctrl.recordBerthing(req, res, next)
    );

    /**
     * GET /vves
     *
     * Retrieves all Vessel Visit Executions currently registered in the system.
     * Intended for monitoring and operational dashboards.
     *
     * @openapi
     * /vves:
     *   get:
     *     summary: Retrieve all vessel visit executions
     *     tags:
     *       - Vessel Visit Execution
     *     responses:
     *       200:
     *         description: List of vessel visit executions
     *       500:
     *         description: Internal server error
     */
    route.get(
        '',
        (req, res, next) => ctrl.getAllVVEs(req, res, next)
    );

    /**
     * PATCH /vves/{id}/complete
     *
     * Marks a Vessel Visit Execution as completed.
     * This operation finalizes the execution by registering
     * the actual unberthing and departure timestamps.
     *
     * @openapi
     * /vves/{id}/complete:
     *   patch:
     *     summary: Complete a Vessel Visit Execution
     *     tags:
     *       - Vessel Visit Execution
     *     parameters:
     *       - in: path
     *         name: id
     *         required: true
     *         description: Identifier of the Vessel Visit Execution
     *         schema:
     *           type: string
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             type: object
     *             required:
     *               - actualUnberthTime
     *               - actualDepartureTime
     *             properties:
     *               actualUnberthTime:
     *                 type: string
     *                 format: date-time
     *                 example: "2025-12-26T14:00:00Z"
     *               actualDepartureTime:
     *                 type: string
     *                 format: date-time
     *                 example: "2025-12-26T15:30:00Z"
     *     responses:
     *       200:
     *         description: Vessel Visit Execution successfully completed
     *       400:
     *         description: Validation error or inconsistent timestamps
     *       404:
     *         description: Vessel Visit Execution not found
     */
    route.patch(
        '/:id/complete',
        authMiddleware,
        (req, res, next) => ctrl.completeVVE(req, res, next)
    );
};
