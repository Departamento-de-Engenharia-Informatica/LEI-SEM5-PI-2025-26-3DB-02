import { Router } from 'express';
import { Container } from 'typedi';
import config from '../../config';
import IIncidentsController from '../../controllers/IControllers/IIncidentsController';

export default (app: Router) => {
    const route = Router();
    app.use('/incidents', route);

    const controller = Container.get(
        config.controllers.incidents.name
    ) as IIncidentsController;

    /**
     * POST /incidents
     *
     * Creates a new Incident.
     *
     * @openapi
     * /incidents:
     *   post:
     *     summary: Create a new incident
     *     tags:
     *       - Incidents
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             type: object
     *             required:
     *               - incidentTypeId
     *               - description
     *               - startTime
     *               - scope
     *             properties:
     *               incidentTypeId:
     *                 type: string
     *                 example: "T-INC001"
     *               description:
     *                 type: string
     *                 example: "Fog reduced visibility at docking area"
     *               startTime:
     *                 type: string
     *                 format: date-time
     *               scope:
     *                 type: string
     *                 example: "SPECIFIC"
     *               affectedVveIds:
     *                 type: array
     *                 items:
     *                   type: string
     *               upcomingFrom:
     *                 type: string
     *                 format: date-time
     *               upcomingTo:
     *                 type: string
     *                 format: date-time
     *     responses:
     *       201:
     *         description: Incident successfully created
     *       400:
     *         description: Invalid request data
     */
    route.post('/', (req, res, next) =>
        controller.createIncident(req, res, next)
    );

    /**
     * GET /incidents
     *
     * Retrieves a list of incidents with optional filters.
     *
     * @openapi
     * /incidents:
     *   get:
     *     summary: List incidents
     *     tags:
     *       - Incidents
     *     parameters:
     *       - in: query
     *         name: status
     *         schema:
     *           type: string
     *       - in: query
     *         name: scope
     *         schema:
     *           type: string
     *       - in: query
     *         name: from
     *         schema:
     *           type: string
     *           format: date-time
     *       - in: query
     *         name: to
     *         schema:
     *           type: string
     *           format: date-time
     *     responses:
     *       200:
     *         description: List of incidents
     */
    route.get('/', (req, res, next) =>
        controller.listIncidents(req, res, next)
    );

    /**
     * GET /incidents/{id}
     *
     * Retrieves a single incident by its identifier.
     *
     * @openapi
     * /incidents/{id}:
     *   get:
     *     summary: Get incident by ID
     *     tags:
     *       - Incidents
     *     parameters:
     *       - in: path
     *         name: id
     *         required: true
     *         schema:
     *           type: string
     *     responses:
     *       200:
     *         description: Incident found
     *       404:
     *         description: Incident not found
     */
    route.get('/:id', (req, res, next) =>
        controller.getById(req, res, next)
    );

    /**
     * PATCH /incidents/{id}
     *
     * Updates an existing incident.
     *
     * @openapi
     * /incidents/{id}:
     *   patch:
     *     summary: Update incident details
     *     tags:
     *       - Incidents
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
     *               description:
     *                 type: string
     *               scope:
     *                 type: string
     *               affectedVveIds:
     *                 type: array
     *                 items:
     *                   type: string
     *     responses:
     *       200:
     *         description: Incident updated
     */
    route.patch('/:id', (req, res, next) =>
        controller.updateIncident(req, res, next)
    );

    /**
     * PATCH /incidents/{id}/resolve
     *
     * Marks an incident as resolved.
     *
     * @openapi
     * /incidents/{id}/resolve:
     *   patch:
     *     summary: Resolve an incident
     *     tags:
     *       - Incidents
     *     responses:
     *       200:
     *         description: Incident resolved
     */
    route.patch('/:id/resolve', (req, res, next) =>
        controller.resolveIncident(req, res, next)
    );

    /**
     * POST /incidents/{id}/attach-vve
     *
     * Attaches a Vessel Visit Execution to an incident.
     *
     * @openapi
     * /incidents/{id}/attach-vve:
     *   post:
     *     summary: Attach a VVE to an incident
     *     tags:
     *       - Incidents
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             type: object
     *             properties:
     *               vveId:
     *                 type: string
     *     responses:
     *       200:
     *         description: VVE successfully attached
     */
    route.post('/:id/attach-vve', (req, res, next) =>
        controller.attachVve(req, res, next)
    );
};
