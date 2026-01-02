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
     *                 example: "T-INC001"
     *               name:
     *                 type: string
     *                 example: "Fog"
     *               description:
     *                 type: string
     *                 example: "Reduced visibility due to fog"
     *               severity:
     *                 type: string
     *                 example: "MAJOR"
     *               parentTypeCode:
     *                 type: string
     *                 example: "T-INC000"
     *     responses:
     *       201:
     *         description: Incident type created successfully
     *       400:
     *         description: Invalid input data
     */
    route.post('/', (req, res, next) =>
        controller.createIncidentType(req, res, next)
    );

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
     */
    route.get('/', (req, res, next) =>
        controller.listAll(req, res, next)
    );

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
     *     responses:
     *       200:
     *         description: Incident type found
     *       404:
     *         description: Incident type not found
     */
    route.get('/:code', (req, res, next) =>
        controller.getByCode(req, res, next)
    );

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
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             type: object
     *     responses:
     *       200:
     *         description: Incident type updated
     */
    route.put('/:code', (req, res, next) =>
        controller.updateIncidentType(req, res, next)
    );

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
     *     responses:
     *       204:
     *         description: Incident type deleted
     */
    route.delete('/:code', (req, res, next) =>
        controller.deleteIncidentType(req, res, next)
    );
};
