import {Router} from 'express';
import {Container} from 'typedi';
import IComplementaryTaskController from '../../controllers/IControllers/IComplementaryTaskController';
import config from '../../config';

export default (app: Router) => {
    const route = Router();
    app.use('/complementary-tasks', route);

    const ctrl = Container.get(config.controllers.complementaryTask.name) as IComplementaryTaskController;

    /**
     * @openapi
     * /complementary-tasks:
     *   post:
     *     summary: Create a new complementary task
     *     tags:
     *       - Complementary Tasks
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             type: object
     *             required:
     *               - category
     *               - responsibleTeam
     *               - startTime
     *               - status
     *               - impactsOperations
     *               - vveId
     *             properties:
     *               category:
     *                 type: object
     *                 required: [code]
     *                 properties:
     *                   code:
     *                     type: string
     *                     example: "CAT01"
     *               responsibleTeam:
     *                 type: string
     *                 example: "MaintenanceTeamA"
     *               startTime:
     *                 type: string
     *                 format: date-time
     *                 example: "2025-12-22T13:26:18.088Z"
     *               status:
     *                 type: string
     *                 example: ongoing / completed or canceled
     *                 description: Task status
     *               vveId:
     *                 type: string
     *                 example: "Visit-ULCV-001-EXE-01"
     *     responses:
     *       201:
     *         description: Task created successfully
     *       402:
     *         description: Error creating task
     */
    route.post('', (req, res, next) => ctrl.createTask(req, res, next));

    /**
     * @openapi
     * /complementary-tasks:
     *   get:
     *     summary: List complementary tasks with optional filters
     *     tags:
     *       - Complementary Tasks
     *     parameters:
     *       - in: query
     *         name: vveId
     *         schema:
     *           type: string
     *         required: false
     *         description: Vessel Visit Event identifier
     *       - in: query
     *         name: status
     *         schema:
     *           type: string
     *         required: false
     *         description: Task status
     *       - in: query
     *         name: vesselName
     *         schema:
     *           type: string
     *         required: false
     *         description: Vessel Name
     *     responses:
     *       200:
     *         description: List of tasks retrieved successfully
     *       404:
     *         description: Error listing tasks
     */
    route.get('', (req, res, next) => ctrl.listTasks(req, res, next));

    /**
     * @openapi
     * /complementary-tasks:
     *   patch:
     *     summary: Update an existing complementary task
     *     tags:
     *       - Complementary Tasks
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             type: object
     *             properties:
     *               id:
     *                 type: string
     *                 example: "CT-XXXTTTXX"
     *               category:
     *                 type: object
     *                 properties:
     *                   code:
     *                     type: string
     *                     example: "CAT01"
     *               responsibleTeam:
     *                 type: string
     *                 example: "MaintenanceTeamA"
     *               startTime:
     *                 type: string
     *                 format: date-time
     *                 example: "2025-12-22T13:26:18.088Z"
     *               status:
     *                 type: string
     *                 example: ongoing / completed or canceled
     *               vveId:
     *                 type: string
     *                 example: "Visit-ULCV-001-EXE-01"
     *     responses:
     *       200:
     *         description: Task updated successfully
     *       404:
     *         description: Task not found or update error
     */
    route.patch('', (req, res, next) => ctrl.updateTask(req, res, next));
};