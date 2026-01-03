// routes/incidents.ts
import { Router } from "express";
import { Container } from "typedi";
import config from "../../config";
import IIncidentsController from "../../controllers/IControllers/IIncidentsController";

export default (app: Router) => {
    const route = Router();
    app.use("/incidents", route);

    const controller = Container.get(config.controllers.incidents.name) as IIncidentsController;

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
     *           examples:
     *             allOngoing:
     *               summary: Active incident affecting all ongoing VVEs
     *               value:
     *                 id: "INC-001"
     *                 incidentTypeId: "T-INC0001"
     *                 startTime: "2025-12-25T08:30:00.000Z"
     *                 endTime: null
     *                 description: "Worker slipped in yard"
     *                 createdBy: "diogomsgoncalves566@gmail.com"
     *                 scope: "ALL_ONGOING"
     *                 affectedVveIds: []
     *                 upcomingFrom: null
     *                 upcomingTo: null
     *                 status: "ACTIVE"
     *             specific:
     *               summary: Active incident affecting specific VVEs
     *               value:
     *                 id: "INC-002"
     *                 incidentTypeId: "T-INC0003"
     *                 startTime: "2025-12-25T10:15:00.000Z"
     *                 endTime: null
     *                 description: "Crane malfunction affecting a specific execution"
     *                 createdBy: "diogomsgoncalves566@gmail.com"
     *                 scope: "SPECIFIC"
     *                 affectedVveIds:
     *                   - "Visit-ULCV-003-EXE-01"
     *                 upcomingFrom: null
     *                 upcomingTo: null
     *                 status: "ACTIVE"
     *             upcoming:
     *               summary: Active incident affecting upcoming VVEs in a window
     *               value:
     *                 id: "INC-003"
     *                 incidentTypeId: "T-INC0002"
     *                 startTime: "2025-12-25T06:00:00.000Z"
     *                 endTime: null
     *                 description: "Weather alert may impact operations later today"
     *                 createdBy: "diogomsgoncalves566@gmail.com"
     *                 scope: "UPCOMING"
     *                 affectedVveIds: []
     *                 upcomingFrom: "2025-12-25T12:00:00.000Z"
     *                 upcomingTo: "2025-12-25T18:00:00.000Z"
     *                 status: "ACTIVE"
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
    route.post("/", (req, res, next) => controller.createIncident(req, res, next));

    /**
     * GET /incidents
     *
     * Retrieves the list of incidents:
     *
     * @openapi
     * /incidents:
     *   get:
     *     summary: List incidents
     *     tags:
     *       - Incidents
     *     responses:
     *       200:
     *         description: List of incidents (or a message when empty)
     *       400:
     *         description: Invalid query parameters
     *       401:
     *         description: Missing or invalid Authorization header
     *       500:
     *         description: Internal server error
     */
    route.get("/", (req, res, next) => controller.listIncidents(req, res, next));

    /**
     * GET /incidents/{id}
     *
     * Retrieves a single incident by id.
     *
     * @openapi
     * /incidents/{id}:
     *   get:
     *     summary: Get an incident by id
     *     tags:
     *       - Incidents
     *     parameters:
     *       - in: path
     *         name: id
     *         required: true
     *         schema:
     *           type: string
     *         example: "INC-001"
     *     responses:
     *       200:
     *         description: Incident found
     *       401:
     *         description: Missing or invalid Authorization header
     *       404:
     *         description: Incident not found
     *       500:
     *         description: Internal server error
     */
    route.get("/:id", (req, res, next) => controller.getIncidentById(req, res, next));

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
     *           examples:
     *             changeTypeAndScope:
     *               summary: Change type, scope, and affected VVEs
     *               value:
     *                 description: "Equipment malfunction detected during unloading process"
     *                 incidentTypeId: "T-INC0003"
     *                 scope: "SPECIFIC"
     *                 affectedVveIds:
     *                   - "Visit-ULCV-003-EXE-01"
     *                 status: "ACTIVE"
     *             markResolvedInline:
     *               summary: Resolve incident in update (endTime set)
     *               value:
     *                 endTime: "2025-12-26T15:30:00.000Z"
     *                 status: "RESOLVED"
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
    route.put("/:id", (req, res, next) => {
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
     *           examples:
     *             resolveNow:
     *               summary: Set endTime to resolve
     *               value:
     *                 endTime: "2025-12-26T15:30:00.000Z"
     *     responses:
     *       200:
     *         description: Incident resolved (duration computed automatically)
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
    route.patch("/:id/resolve", (req, res, next) => controller.resolveIncident(req, res, next));

    /**
     * PATCH /incidents/{id}/attach-vve
     *
     * Attaches a Vessel Visit Execution to an incident.
     *
     * @openapi
     * /incidents/{id}/attach-vve:
     *   patch:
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
     *           examples:
     *             attachOne:
     *               summary: Attach a single VVE id
     *               value:
     *                 vveId: "Visit-PMX-002-EXE-02"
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
    route.patch("/:id/attach-vve", (req, res, next) => controller.attachVve(req, res, next));

    /**
     * PATCH /incidents/{id}/detach-vve
     *
     * Detaches a Vessel Visit Execution from an incident.
     *
     * @openapi
     * /incidents/{id}/detach-vve:
     *   patch:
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
     *           examples:
     *             detachOne:
     *               summary: Detach a single VVE id
     *               value:
     *                 vveId: "Visit-PMX-002-EXE-02"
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
    route.patch("/:id/detach-vve", (req, res, next) => controller.detachVve(req, res, next));

    /**
     * DELETE /incidents/{id}
     *
     * Deletes an incident by id.
     *
     * @openapi
     * /incidents/{id}:
     *   delete:
     *     summary: Delete an incident
     *     tags:
     *       - Incidents
     *     parameters:
     *       - in: path
     *         name: id
     *         required: true
     *         schema:
     *           type: string
     *         example: "INC-001"
     *     responses:
     *       200:
     *         description: Incident deleted
     *       401:
     *         description: Missing or invalid Authorization header
     *       404:
     *         description: Incident not found
     *       409:
     *         description: Conflict (locked, cannot delete)
     *       500:
     *         description: Internal server error
     */
    route.delete("/:id", (req, res, next) => controller.deleteIncident(req, res, next));
};
