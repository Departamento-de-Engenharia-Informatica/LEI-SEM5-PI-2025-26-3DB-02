/**
 * ComplementaryTaskCategory Controller
 * Manages HTTP endpoints for task category administration.
 */
import { Request, Response, NextFunction } from 'express';
import { Inject, Service, Container } from 'typedi';
import config from '../config';
import IComplementaryTaskCategoryController from './IControllers/IComplementaryTaskCategoryController';
import IComplementaryTaskCategoryService from '../services/IServices/IComplementaryTaskCategoryService';
import { IComplementaryTaskCategoryDTO } from '../dto/IComplementaryTaskCategoryDTO';
import { Result } from '../core/logic/Result';

@Service({ name: config.controllers.complementaryTaskCategory.name })
export default class ComplementaryTaskCategoryController
    implements IComplementaryTaskCategoryController {

    /**
     * Parameterless constructor to prevent eager dependency injection during
     * the application's initialization phase. This helps avoid circular
     * dependencies and issues with undefined services at startup.
     */
    constructor() {}

    /**
     * Lazy-loaded getter for the Category Service.
     * Instead of injecting the service through the constructor, it is retrieved
     * directly from the TypeDI Container at runtime only when accessed.
     * * @returns {IComplementaryTaskCategoryService} The service instance resolved from the container.
     * @private
     */
    private get categoryService(): IComplementaryTaskCategoryService {
        return Container.get(config.services.complementaryTaskCategory.name);
    }

    /**
     * POST /complementary-tasks/categories
     * Creates a new category (e.g., Maintenance, Cleaning).
     */
    public async createCategory(
        req: Request,
        res: Response,
        next: NextFunction
    ) {
        try {
            const categoryOrError =
                await this.categoryService.createCategory(
                    req.body as IComplementaryTaskCategoryDTO
                ) as Result<IComplementaryTaskCategoryDTO>;

            if (categoryOrError.isFailure) {
                return res.status(400).json({
                    error: categoryOrError.errorValue
                });
            }

            return res.status(201).json(categoryOrError.getValue());
        } catch (e) {
            return next(e);
        }
    }

    /**
     * GET /complementary-tasks/categories
     * Retrieves all available task categories.
     */
    public async listAll(
        req: Request,
        res: Response,
        next: NextFunction
    ) {
        try {
            const categoriesOrError =
                await this.categoryService.listAll() as Result<IComplementaryTaskCategoryDTO[]>;

            if (categoriesOrError.isFailure) {
                return res.status(404).json({
                    error: categoriesOrError.errorValue
                });
            }

            const categoriesDTO = categoriesOrError.getValue();

            if (categoriesDTO.length === 0) {
                return res.status(200).json({
                    alert: 'No complementary task categories found.'
                });
            }

            return res.status(200).json(categoriesDTO);
        } catch (e) {
            return next(e);
        }
    }

    /**
     * GET /complementary-tasks/categories/:code
     * Retrieves a category by code.
     */
    public async getByCode(
        req: Request,
        res: Response,
        next: NextFunction
    ) {
        try {
            const { code } = req.params;

            const result =
                await this.categoryService.getByCode(code) as Result<IComplementaryTaskCategoryDTO>;

            if (result.isFailure) {
                return res.status(404).json({ error: result.errorValue });
            }

            return res.status(200).json(result.getValue());
        } catch (e) {
            return next(e);
        }
    }

    /**
     * PUT /complementary-tasks/categories/:code
     * Updates an existing category.
     */
    public async updateCategory(
        req: Request,
        res: Response,
        next: NextFunction
    ) {
        try {
            const { code } = req.params;

            const result =
                await this.categoryService.updateCategory(
                    code,
                    req.body as IComplementaryTaskCategoryDTO
                ) as Result<IComplementaryTaskCategoryDTO>;

            if (result.isFailure) {
                return res.status(400).json({ error: result.errorValue });
            }

            return res.status(200).json(result.getValue());
        } catch (e) {
            return next(e);
        }
    }

    /**
     * DELETE /complementary-tasks/categories/:code
     * Deletes a category.
     */
    public async deleteCategory(
        req: Request,
        res: Response,
        next: NextFunction
    ) {
        try {
            const { code } = req.params;

            const result =
                await this.categoryService.deleteCategory(code) as Result<void>;

            if (result.isFailure) {
                return res.status(404).json({ error: result.errorValue });
            }

            return res.status(204).send();
        } catch (e) {
            return next(e);
        }
    }
}
