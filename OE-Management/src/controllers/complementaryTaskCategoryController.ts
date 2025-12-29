/**
 * ComplementaryTaskCategory Controller
 * Manages HTTP endpoints for task category administration.
 */
import { Request, Response, NextFunction } from 'express';
import { Inject, Service } from 'typedi';
import config from '../config';

import IComplementaryTaskCategoryController from './IControllers/IComplementaryTaskCategoryController';
import IComplementaryTaskCategoryService from '../services/IServices/IComplementaryTaskCategoryService';
import { IComplementaryTaskCategoryDTO } from '../dto/IComplementaryTaskCategoryDTO';
import { Result } from '../core/logic/Result';

@Service({ name: config.controllers.complementaryTaskCategory.name })
export default class ComplementaryTaskCategoryController
    implements IComplementaryTaskCategoryController {

    constructor(
        @Inject(config.services.complementaryTaskCategory.name)
        private categoryServiceInstance: IComplementaryTaskCategoryService
    ) {}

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
                await this.categoryServiceInstance.createCategory(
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
                await this.categoryServiceInstance.listAll() as Result<IComplementaryTaskCategoryDTO[]>;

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
                await this.categoryServiceInstance.getByCode(code) as Result<IComplementaryTaskCategoryDTO>;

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
                await this.categoryServiceInstance.updateCategory(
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
                await this.categoryServiceInstance.deleteCategory(code) as Result<void>;

            if (result.isFailure) {
                return res.status(404).json({ error: result.errorValue });
            }

            return res.status(204).send();
        } catch (e) {
            return next(e);
        }
    }
}
