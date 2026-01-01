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
    route.post('/create', authMiddleware, (req, res, next) => ctrl.createVVE(req, res, next));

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
    route.patch('/:id/berthing', authMiddleware, (req, res, next) => ctrl.recordBerthing(req, res, next));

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
    route.get('', (req, res, next) => ctrl.getAllVVEs(req, res, next));

    /**
     * GET /vves/search
     *
     * Searches Vessel Visit Executions (VVEs) using optional filters and returns
     * a list including calculated operational metrics required by US 4.1.10.
     *
     * Supported query params:
     * - from: ISO date or date-time lower bound (inclusive), applied to actualArrivalTime
     * - to: ISO date or date-time upper bound (inclusive), applied to actualArrivalTime
     * - vesselId: filter by vessel identifier
     * - status: filter by execution status (e.g. IN_PROGRESS, COMPLETED)
     *
     * @openapi
     * /vves/search:
     *   get:
     *     summary: Search vessel visit executions with metrics
     *     tags:
     *       - Vessel Visit Execution
     *     parameters:
     *       - in: query
     *         name: from
     *         required: false
     *         description: Lower bound (inclusive) applied to actualArrivalTime
     *         schema:
     *           type: string
     *           format: date-time
     *           example: "2025-12-01T00:00:00Z"
     *       - in: query
     *         name: to
     *         required: false
     *         description: Upper bound (inclusive) applied to actualArrivalTime
     *         schema:
     *           type: string
     *           format: date-time
     *           example: "2025-12-31T23:59:59Z"
     *       - in: query
     *         name: vesselId
     *         required: false
     *         description: Filter by vessel identifier
     *         schema:
     *           type: string
     *           example: "Feeder Alpha"
     *       - in: query
     *         name: status
     *         required: false
     *         description: Filter by execution status
     *         schema:
     *           type: string
     *           example: "IN_PROGRESS"
     *     responses:
     *       200:
     *         description: List of vessel visit executions with calculated metrics
     *       400:
     *         description: Invalid query parameters
     *       401:
     *         description: Unauthorized
     */
    route.get('/search', authMiddleware, (req, res, next) => ctrl.searchVVEs(req, res, next));



    /**
     * GET /vves/{id}/parent-operation-plan
     *
     * Retrieves the parent Operation Plan associated with
     * a specific Vessel Visit Execution (VVE).
     *
     * @openapi
     * /vves/{id}/parent-operation-plan:
     *   get:
     *     summary: Get parent operation plan from a VVE
     *     tags:
     *       - Vessel Visit Execution
     *     parameters:
     *       - in: path
     *         name: id
     *         required: true
     *         description: Identifier of the Vessel Visit Execution
     *         schema:
     *           type: string
     *     responses:
     *       200:
     *         description: Parent operation plan retrieved successfully
     *       404:
     *         description: VVE or parent operation plan not found
     *       401:
     *         description: Unauthorized
     */
    route.get(
        '/:id/parent-operation-plan',
        authMiddleware,
        (req, res, next) =>
            ctrl.getParentOperationPlanFromVVE(req, res, next)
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
    route.patch('/:id/complete', authMiddleware, (req, res, next) => ctrl.completeVVE(req, res, next));
    /**
     * POST /vves/{id}/executed-operations
     *
     * Adds an executed operation to a Vessel Visit Execution.
     * Supports both planned and unplanned executions.
     *
     * @openapi
     * /vves/{id}/executed-operations:
     *   post:
     *     summary: Add an executed operation to a VVE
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
     *               operationPlanId:
     *                 type: string
     *                 description: Existing operation plan ID (for planned execution)
     *                 example: "OPL-ITEM-001"
     *               overrides:
     *                 type: object
     *                 description: Optional overrides for planned execution
     *               unplannedData:
     *                 type: object
     *                 description: Data for unplanned execution
     *                 properties:
     *                   dockId:
     *                     type: string
     *                   craneId:
     *                     type: string
     *                   storageId:
     *                     type: string
     *                   staffIds:
     *                     type: array
     *                     items:
     *                       type: string
     *                   executionNotes:
     *                     type: string
     *     responses:
     *       200:
     *         description: Executed operation successfully added
     *       400:
     *         description: Validation error
     *       404:
     *         description: VVE not found
     *       401:
     *         description: Unauthorized
     */
    route.post(
        '/:id/executed-operations',
        authMiddleware,
        (req, res, next) =>
            ctrl.addExecutedOperation(req, res, next)
    );

};