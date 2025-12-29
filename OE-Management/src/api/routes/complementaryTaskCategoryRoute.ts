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
     * Used to classify non-cargo-related operational activities
     * during vessel visits.
     *
     * @openapi
     * /complementary-tasks-categories:
     *   post:
     *     summary: Create a complementary task category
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
     *                 example: "CTC001"
     *               name:
     *                 type: string
     *                 example: "Security Check"
     *               description:
     *                 type: string
     *                 example: "Onboard safety and security inspections"
     *               duration:
     *                 type: number
     *                 example: 60
     *     responses:
     *       201:
     *         description: Category successfully created
     *       400:
     *         description: Invalid input data
     *       409:
     *         description: Category code already exists
     */
    route.post('', (req, res, next) =>
        ctrl.createCategory(req, res, next)
    );

    /**
     * GET /complementary-tasks-categories
     *
     * Retrieves all Complementary Task Categories.
     *
     * @openapi
     * /complementary-tasks-categories:
     *   get:
     *     summary: List all complementary task categories
     *     tags:
     *       - Complementary Task Categories
     *     responses:
     *       200:
     *         description: List of task categories
     *       404:
     *         description: No categories found
     */
    route.get('', (req, res, next) =>
        ctrl.listAll(req, res, next)
    );

    /**
     * GET /complementary-tasks-categories/{code}
     *
     * Retrieves a Complementary Task Category by its unique code.
     *
     * @openapi
     * /complementary-tasks-categories/{code}:
     *   get:
     *     summary: Get a complementary task category by code
     *     tags:
     *       - Complementary Task Categories
     *     parameters:
     *       - in: path
     *         name: code
     *         required: true
     *         schema:
     *           type: string
     *         example: "CTC001"
     *     responses:
     *       200:
     *         description: Category found
     *       404:
     *         description: Category not found
     */
    route.get('/:code', (req, res, next) =>
        ctrl.getByCode(req, res, next)
    );

    /**
     * PUT /complementary-tasks-categories/{code}
     *
     * Updates an existing Complementary Task Category.
     *
     * @openapi
     * /complementary-tasks-categories/{code}:
     *   put:
     *     summary: Update a complementary task category
     *     tags:
     *       - Complementary Task Categories
     *     parameters:
     *       - in: path
     *         name: code
     *         required: true
     *         schema:
     *           type: string
     *         example: "CTC001"
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             type: object
     *             properties:
     *               name:
     *                 type: string
     *               description:
     *                 type: string
     *               duration:
     *                 type: number
     *     responses:
     *       200:
     *         description: Category successfully updated
     *       404:
     *         description: Category not found
     */
    route.put('/:code', (req, res, next) =>
        ctrl.updateCategory(req, res, next)
    );

    /**
     * DELETE /complementary-tasks-categories/{code}
     *
     * Deletes a Complementary Task Category.
     *
     * @openapi
     * /complementary-tasks-categories/{code}:
     *   delete:
     *     summary: Delete a complementary task category
     *     tags:
     *       - Complementary Task Categories
     *     parameters:
     *       - in: path
     *         name: code
     *         required: true
     *         schema:
     *           type: string
     *         example: "CTC001"
     *     responses:
     *       204:
     *         description: Category successfully deleted
     *       404:
     *         description: Category not found
     */
    route.delete('/:code', (req, res, next) =>
        ctrl.deleteCategory(req, res, next)
    );
};
