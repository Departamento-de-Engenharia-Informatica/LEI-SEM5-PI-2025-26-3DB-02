import { Router } from 'express';
import { Container } from 'typedi';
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
     *                 example: "Visit-ULCV-003"
     *               vesselId:
     *                 type: string
     *                 example: "Ever Summit"
     *               operationPlanId:
     *                 type: string
     *                 example: "OPL-464C6ABC"
     *               actualArrivalTime:
     *                 type: string
     *                 format: date-time
     *                 example: "2025-12-25T08:30:00Z"
     *     responses:
     *       201:
     *         description: Vessel Visit Execution successfully created
     *       400:
     *         description: Invalid input data or no operation plans for the VVN ID
     *       401:
     *         description: Unauthorized
     */
    route.post('/create', authMiddleware, (req, res, next) => ctrl.createVVE(req, res, next));

    /**
     * PATCH /vves/:id/berthing
     *
     * Updates the berthing information of an existing Vessel Visit Execution.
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
     *         schema:
     *           type: string
     *           example: "VVN-RESOLUTION-ERROR-EXE-01"
     *         description: Identifier of the Vessel Visit Execution
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             type: object
     *             properties:
     *               actualDockId:
     *                 type: string
     *                 example: "Dock-PPX-1"
     *               actualBerthTime:
     *                 type: string
     *                 format: date-time
     *                 example: "2025-12-26T08:30:00Z"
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
     * Searches Vessel Visit Executions (VVEs)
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
     *         schema:
     *           type: string
     *           format: date-time
     *           example: "2025-12-01T00:00:00Z"
     *       - in: query
     *         name: to
     *         schema:
     *           type: string
     *           format: date-time
     *           example: "2025-12-31T23:59:59Z"
     *     responses:
     *       200:
     *         description: List of vessel visit executions
     *       400:
     *         description: Invalid query parameters
     *       401:
     *         description: Unauthorized
     */
    route.get('/search', authMiddleware, (req, res, next) => ctrl.searchVVEs(req, res, next));

    /**
     * GET /vves/{id}/parent-operation-plan
     *
     * Retrieves the parent Operation Plan for a specific VVE.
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
    route.get('/:id/parent-operation-plan', authMiddleware, (req, res, next) => ctrl.getParentOperationPlanFromVVE(req, res, next));

    /**
     * PATCH /vves/{id}/complete
     *
     * Marks a Vessel Visit Execution as completed.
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
     *           example: "VVN-RESOLUTION-ERROR-EXE-01"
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
     *                 example: "2025-12-26T08:30:00Z"
     *               actualDepartureTime:
     *                 type: string
     *                 format: date-time
     *                 example: "2025-12-26T08:30:00Z"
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
     * patch /vves/{id}/executed-operations
     *
     * Adds an executed operation to a Vessel Visit Execution.
     *
     * @openapi
     * /vves/{id}/executed-operations:
     *   patch:
     *     summary: Add an executed operation to a VVE
     *     tags:
     *       - Vessel Visit Execution
     *     parameters:
     *       - in: path
     *         name: id
     *         required: true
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
     *                 example: "OPL-464C6ABC"
     *               overrides:
     *                 type: object
     *               unplannedData:
     *                 type: object
     *                 properties:
     *                   dockId:
     *                     type: string
     *                     example: "Dock-PPX-1"
     *                   craneId:
     *                     type: string
     *                     example: "RES-FDR-STS-01"
     *                   storageId:
     *                     type: string
     *                   staffIds:
     *                     type: array
     *                     items:
     *                       type: string
     *                     example: ["Ana Pereira"]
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
    route.patch('/:id/executed-operations', authMiddleware, (req, res, next) => ctrl.addExecutedOperation(req, res, next));
};
