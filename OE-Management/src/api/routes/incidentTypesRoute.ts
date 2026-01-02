// routes/incident-types.ts
import { Router } from 'express';
import { Container } from 'typedi';
import config from '../../config';
import IIncidentTypesController from '../../controllers/IControllers/IIncidentTypesController';

export default (app: Router) => {
    const route = Router();
    app.use('/incident-types', route);

    const controller = Container.get(
        config.controllers.incidentTypes.name
    ) as IIncidentTypesController;

    /**
     * POST /incident-types
     *
     * Creates a new incident type.
     *
     * Bootstrap reference values:
     * - ids seeded: T-INC0001, T-INC0002, T-INC0003
     * - severity: MAJOR, CRITICAL, MINOR
     *
     * @openapi
     * /incident-types:
     *   post:
     *     summary: Create a new incident type
     *     tags:
     *       - Incident Types
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             type: object
     *             required:
     *               - code
     *               - name
     *               - description
     *               - severity
     *             properties:
     *               code:
     *                 type: string
     *                 example: "T-INC0004"
     *               name:
     *                 type: string
     *                 example: "Fog"
     *               description:
     *                 type: string
     *                 example: "Reduced visibility due to fog"
     *               severity:
     *                 type: string
     *                 example: "MAJOR"
     *                 enum: [MINOR, MAJOR, CRITICAL]
     *               parentTypeCode:
     *                 type: string
     *                 example: "T-INC0001"
     *     responses:
     *       201:
     *         description: Incident type created successfully
     *       400:
     *         description: Invalid input data (validation, parentTypeCode format, self parent)
     *       401:
     *         description: Missing or invalid Authorization header
     *       409:
     *         description: Duplicate code (already exists)
     *       500:
     *         description: Internal server error
     */
    route.post('/', (req, res, next) => controller.createIncidentType(req, res, next));

    /**
     * GET /incident-types
     *
     * Retrieves all incident types.
     *
     * @openapi
     * /incident-types:
     *   get:
     *     summary: List all incident types
     *     tags:
     *       - Incident Types
     *     responses:
     *       200:
     *         description: List of incident types
     *       400:
     *         description: Invalid filters
     *       401:
     *         description: Missing or invalid Authorization header
     *       500:
     *         description: Internal server error
     */
    route.get('/', (req, res, next) => controller.listAll(req, res, next));

    /**
     * GET /incident-types/{code}
     *
     * Retrieves a single incident type by code.
     *
     * @openapi
     * /incident-types/{code}:
     *   get:
     *     summary: Get incident type by code
     *     tags:
     *       - Incident Types
     *     parameters:
     *       - in: path
     *         name: code
     *         required: true
     *         schema:
     *           type: string
     *         example: "T-INC0002"
     *     responses:
     *       200:
     *         description: Incident type found
     *       401:
     *         description: Missing or invalid Authorization header
     *       404:
     *         description: Incident type not found
     *       500:
     *         description: Internal server error
     */
    route.get('/:code', (req, res, next) => controller.getByCode(req, res, next));

    /**
     * PUT /incident-types/{code}
     *
     * Updates an existing incident type.
     *
     * @openapi
     * /incident-types/{code}:
     *   put:
     *     summary: Update an incident type
     *     tags:
     *       - Incident Types
     *     parameters:
     *       - in: path
     *         name: code
     *         required: true
     *         schema:
     *           type: string
     *         example: "T-INC0002"
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             type: object
     *             properties:
     *               name:
     *                 type: string
     *                 example: "Equipment Failure"
     *               description:
     *                 type: string
     *                 example: "Equipment malfunctions"
     *               severity:
     *                 type: string
     *                 enum: [MINOR, MAJOR, CRITICAL]
     *                 example: "CRITICAL"
     *               parentTypeCode:
     *                 type: string
     *                 example: null
     *     responses:
     *       200:
     *         description: Incident type updated
     *       400:
     *         description: Invalid input data
     *       401:
     *         description: Missing or invalid Authorization header
     *       404:
     *         description: Incident type not found
     *       409:
     *         description: Duplicate conflict (if code change is supported elsewhere)
     *       500:
     *         description: Internal server error
     */
    route.put('/:code', (req, res, next) => controller.updateIncidentType(req, res, next));

    /**
     * DELETE /incident-types/{code}
     *
     * Deletes an incident type.
     *
     * @openapi
     * /incident-types/{code}:
     *   delete:
     *     summary: Delete an incident type
     *     tags:
     *       - Incident Types
     *     parameters:
     *       - in: path
     *         name: code
     *         required: true
     *         schema:
     *           type: string
     *         example: "T-INC0003"
     *     responses:
     *       204:
     *         description: Incident type deleted
     *       401:
     *         description: Missing or invalid Authorization header
     *       404:
     *         description: Incident type not found
     *       409:
     *         description: Cannot delete due to existing incidents referencing this type
     *       500:
     *         description: Internal server error
     */
    route.delete('/:code', (req, res, next) => controller.deleteIncidentType(req, res, next));
};
