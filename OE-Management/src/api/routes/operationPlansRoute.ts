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
     *                 example: daily, heuristics, multipleResources or genetic
     *     responses:
     *       200:
     *         description: Daily operation plan successfully generated
     */
    route.post('/preview', authMiddleware, (req, res, next) => ctrl.generatePlans(req, res, next)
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
     *                 example: daily, heuristics, multipleResources or genetic
     *     responses:
     *       200:
     *        description: Operation plan(s) successfully persisted
     */
    route.post('/save', authMiddleware, (req, res, next) => ctrl.savePlans(req, res, next));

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
    route.get('/utilization', (req, res, next) => ctrl.getResourceUtilization(req, res, next));


    /**
     * GET /operation-plans/all
     *
     * Returns all operation plans, regardless of date.
     *
     * @openapi
     * /operation-plans/all:
     *   get:
     *     summary: Retrieve all operation plans
     *     tags:
     *       - Operation Plans
     *     security:
     *       - bearerAuth: []
     *     responses:
     *       200:
     *         description: List of all operation plans successfully retrieved
     *       401:
     *         description: Unauthorized – missing or invalid token
     *       500:
     *         description: Internal server error
     */
    route.get('/all', (req, res, next) => ctrl.listAllOperationPlans(req, res, next));

    /**
     * GET /operation-plans/listOperationPlansByDate
     *
     * Lists all operation plans within a date range.
     *
     * @openapi
     * /operation-plans/listOperationPlansByDate:
     *   get:
     *     summary: List operation plans by date range
     *     tags:
     *       - Operation Plans
     *     parameters:
     *       - in: query
     *         name: startDate
     *         required: true
     *         schema:
     *           type: string
     *           format: date
     *         description: Start date of the search period (YYYY-MM-DD)
     *       - in: query
     *         name: endDate
     *         required: true
     *         schema:
     *           type: string
     *           format: date
     *         description: End date of the search period (YYYY-MM-DD)
     *     responses:
     *       200:
     *         description: List of operation plans successfully retrieved
     *       400:
     *         description: Missing or invalid query parameters
     *       500:
     *         description: Internal server error
     */
    route.get('/listOperationPlansByDate', authMiddleware, (req, res, next) => ctrl.listOperationPlansByDate(req, res, next));

    /**
     * PUT /operation-plans/{operationalPlanId}/vvns/{vvnId}
     *
     * Updates a specific operation plan by Operational Plan ID and Vessel Visit Notification (VVN) ID.
     * Requires audit info (`reasonForChange`) in the body for tracking changes.
     *
     * @openapi
     * /operation-plans/{operationalPlanId}/vvns/{vvnId}:
     *   put:
     *     summary: Update operation plan by Operational Plan ID and VVN ID
     *     tags:
     *       - Operation Plans
     *     parameters:
     *       - in: path
     *         name: operationalPlanId
     *         required: true
     *         schema:
     *           type: string
     *         description: Operational Plan identifier (OPL-XXXXXXXX)
     *       - in: path
     *         name: vvnId
     *         required: true
     *         schema:
     *           type: string
     *         description: Vessel Visit Notification ID (Visit-XXXX)
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             type: object
     *             required:
     *               - reasonForChange
     *             properties:
     *               reasonForChange:
     *                 type: string
     *                 description: Reason for the update (required for audit purposes)
     *               sequentialId:
     *                 type: integer
     *                 description: New execution order of the vessel in the plan
     *               startHour:
     *                 type: integer
     *                 description: Updated scheduled start hour
     *               endHour:
     *                 type: integer
     *                 description: Updated scheduled end hour
     *               arrivalHour:
     *                 type: integer
     *                 description: Updated vessel arrival hour
     *               desiredDepartureHour:
     *                 type: integer
     *                 description: Updated desired departure hour
     *               dockId:
     *                 type: string
     *                 description: Updated dock assignment
     *               craneId:
     *                 type: string
     *                 description: Updated crane assignment
     *               storageId:
     *                 type: string
     *                 description: Updated storage area assignment
     *               staffIds:
     *                 type: array
     *                 items:
     *                   type: string
     *                 description: Updated list of staff assigned
     *               status:
     *                 type: string
     *                 enum:
     *                   - SCHEDULED
     *                   - STARTED
     *                   - COMPLETED
     *                   - CANCELLED
     *                 description: Updated execution status
     *     responses:
     *       200:
     *         description: Operation plan updated successfully
     *       400:
     *         description: Missing parameters or invalid input
     *       409:
     *         description: Conflict when updating the plan
     *       500:
     *         description: Internal server error
     */
    route.put('/:operationalPlanId/vvns/:vvnId', authMiddleware, (req, res, next) => ctrl.updateOperationPlan(req, res, next));

    /**
     * GET /operation-plans/missing?date=YYYY-MM-DD
     *
     * Returns VVNs that do not have an associated Operation Plan in OEM for that day.
     *
     * @openapi
     * /operation-plans/missing:
     *   get:
     *     summary: List VVNs that have no Operation Plan (Missing Plans)
     *     tags:
     *       - Operation Plans
     *     parameters:
     *       - in: query
     *         name: date
     *         required: true
     *         schema:
     *           type: string
     *           example: "2025-12-30"
     *     responses:
     *       200:
     *         description: List of VVNs without an Operation Plan for the given day
     *       400:
     *         description: Missing or invalid query parameters
     */
    route.get('/missing', authMiddleware, (req, res, next) =>
        ctrl.listMissingPlans(req, res, next)
    );

    /**
     * POST /operation-plans/regenerate
     *
     * Regenerates all Operation Plans for a given day using the selected algorithm.
     * This overwrites any existing plans for that day.
     *
     * @openapi
     * /operation-plans/regenerate:
     *   post:
     *     summary: Regenerate all Operation Plans for a given day
     *     tags:
     *       - Operation Plans
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             type: object
     *             required:
     *               - date
     *               - algorithm
     *             properties:
     *               date:
     *                 type: string
     *                 example: "2025-12-30"
     *               algorithm:
     *                 type: string
     *                 example: heuristics
     *     responses:
     *       200:
     *         description: Plans successfully regenerated, with overwrite applied
     *       400:
     *         description: Validation error
     */
    route.post('/regenerate', authMiddleware, (req, res, next) =>
        ctrl.regeneratePlans(req, res, next)
    );


};