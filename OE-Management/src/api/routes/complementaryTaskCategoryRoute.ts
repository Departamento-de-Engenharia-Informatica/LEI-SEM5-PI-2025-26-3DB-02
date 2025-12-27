import { Router } from 'express';
import { Container } from 'typedi';
import config from '../../config';
import IComplementaryTaskCategoryController from '../../controllers/IControllers/IComplementaryTaskCategoryController';

export default (app: Router) => {
    const route = Router();
    app.use('/complementary-tasks-categories', route);

    const ctrl = Container.get(
        config.controllers.complementaryTaskCategory.name
    ) as IComplementaryTaskCategoryController;

    /**
     * POST /complementary-tasks-categories
     *
     * Creates a new Complementary Task Category.
     * Categories are used to classify operational or auxiliary tasks
     * associated with vessel operations.
     *
     * @openapi
     * /complementary-tasks-categories:
     *   post:
     *     summary: Create a new complementary task category
     *     tags:
     *       - Complementary Task Categories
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
     *             properties:
     *               code:
     *                 type: string
     *                 example: "CAT01"
     *               name:
     *                 type: string
     *                 example: "Maintenance"
     *               description:
     *                 type: string
     *                 example: "Maintenance and repair related tasks"
     *               duration:
     *                 type: number
     *                 example: 120
     *     responses:
     *       201:
     *         description: Complementary task category successfully created
     *       400:
     *         description: Invalid input data
     */
    route.post('', (req, res, next) => ctrl.createCategory(req, res, next));

    /**
     * GET /complementary-tasks-categories
     *
     * Retrieves all registered complementary task categories.
     *
     * @openapi
     * /complementary-tasks-categories:
     *   get:
     *     summary: List all complementary task categories
     *     tags:
     *       - Complementary Task Categories
     *     responses:
     *       200:
     *         description: List of complementary task categories
     *       404:
     *         description: No categories found
     */
    route.get('', (req, res, next) => ctrl.listAll(req, res, next));
};
