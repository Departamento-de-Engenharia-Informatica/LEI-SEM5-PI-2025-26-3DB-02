// routes/incidents.ts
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
     *             $ref: '#/components/schemas/CreateIncidentRequest'
     *           example:
     *             id: "INC-001"
     *             incidentTypeId: "T-INC0001"
     *             startTime: "2025-12-25T08:30:00.000Z"
     *             description: "Worker slipped in yard"
     *             createdBy: "diogomsgoncalves566@gmail.com"
     *             scope: "ALL_ONGOING"
     *             affectedVveIds: []
     *             status: "ACTIVE"
     *     responses:
     *       201:
     *         description: Incident successfully created
     *       400:
     *         description: Invalid request data (validation errors)
     *       401:
     *         description: Missing or invalid Authorization header
     *       404:
     *         description: IncidentType not found (invalid incidentTypeId)
     *       409:
     *         description: Duplicate incident id or conflict
     *       500:
     *         description: Internal server error
     */
    route.post('/', (req, res, next) => controller.createIncident(req, res, next));

    /**
     * GET /incidents
     *
     * Retrieves a list of all incidents
     *
     * @openapi
     * /incidents:
     *   get:
     *     summary: List all incidents
     *     tags:
     *       - Incidents
     *     responses:
     *       200:
     *         description: List of incidents
     *       400:
     *         description: Invalid query parameters
     *       401:
     *         description: Missing or invalid Authorization header
     *       500:
     *         description: Internal server error
     */
    route.get('/', (req, res, next) => controller.listIncidents(req, res, next));

    /**
     * PUT /incidents/{id}
     *
     * Updates an existing incident.
     *
     * @openapi
     * /incidents/{id}:
     *   put:
     *     summary: Update incident details
     *     tags:
     *       - Incidents
     *     parameters:
     *       - in: path
     *         name: id
     *         required: true
     *         schema:
     *           type: string
     *         example: "INC-001"
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             $ref: '#/components/schemas/UpdateIncidentRequest'
     *           example:
     *             id: "INC-001"
     *             description: "Equipment malfunction detected during unloading process"
     *             incidentTypeId: "T-INC0003"
     *             scope: "SPECIFIC"
     *             affectedVveIds:
     *               - "Visit-ULCV-003-EXE-01"
     *             endTime: "2025-12-26T15:30:00.000Z"
     *             status: "RESOLVED"
     *     responses:
     *       200:
     *         description: Incident updated
     *       400:
     *         description: Invalid request data
     *       401:
     *         description: Missing or invalid Authorization header
     *       404:
     *         description: Incident not found
     *       409:
     *         description: Conflict (locked, already resolved, invalid transition)
     *       500:
     *         description: Internal server error
     */
    route.put('/:id', (req, res, next) => {
        req.body = { ...(req.body ?? {}), id: req.params.id };
        return controller.updateIncident(req, res, next);
    });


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
     *     parameters:
     *       - in: path
     *         name: id
     *         required: true
     *         schema:
     *           type: string
     *         example: "INC-001"
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             $ref: '#/components/schemas/ResolveIncidentRequest'
     *     responses:
     *       200:
     *         description: Incident resolved
     *       400:
     *         description: Invalid request data (missing endTime, invalid endTime)
     *       401:
     *         description: Missing or invalid Authorization header
     *       404:
     *         description: Incident not found
     *       409:
     *         description: Conflict (already resolved, locked)
     *       500:
     *         description: Internal server error
     */
    route.patch('/:id/resolve', (req, res, next) => controller.resolveIncident(req, res, next));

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
     *     parameters:
     *       - in: path
     *         name: id
     *         required: true
     *         schema:
     *           type: string
     *         example: "INC-001"
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             $ref: '#/components/schemas/AttachVveRequest'
     *     responses:
     *       200:
     *         description: VVE successfully attached
     *       400:
     *         description: Invalid request data (missing vveId, invalid format)
     *       401:
     *         description: Missing or invalid Authorization header
     *       404:
     *         description: Incident not found, or VVE not found
     *       409:
     *         description: Conflict (already attached, incident resolved)
     *       500:
     *         description: Internal server error
     */
    route.patch('/:id/attach-vve', (req, res, next) => controller.attachVve(req, res, next));

    /**
     * POST /incidents/{id}/detach-vve
     *
     * Detaches a Vessel Visit Execution from an incident.
     *
     * @openapi
     * /incidents/{id}/detach-vve:
     *   post:
     *     summary: Detach a VVE from an incident
     *     tags:
     *       - Incidents
     *     parameters:
     *       - in: path
     *         name: id
     *         required: true
     *         schema:
     *           type: string
     *         example: "INC-001"
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             $ref: '#/components/schemas/DetachVveRequest'
     *     responses:
     *       200:
     *         description: VVE successfully detached
     *       400:
     *         description: Invalid request data (missing vveId, invalid format)
     *       401:
     *         description: Missing or invalid Authorization header
     *       404:
     *         description: Incident not found, or VVE not found
     *       409:
     *         description: Conflict (not attached, incident resolved)
     *       500:
     *         description: Internal server error
     */
    route.patch('/:id/detach-vve', (req, res, next) => controller.detachVve(req, res, next));
};
