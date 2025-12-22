/**
 * ComplementaryTaskCategory Controller
 * * Manages HTTP endpoints for task category administration.
 */
import { Request, Response, NextFunction } from 'express';
import { Inject, Service } from 'typedi';
import config from "../config";
import IComplementaryTaskCategoryController from "./IControllers/IComplementaryTaskCategoryController";
import IComplementaryTaskCategoryService from '../services/IServices/IComplementaryTaskCategoryService';
import { IComplementaryTaskCategoryDTO } from '../dto/IComplementaryTaskCategoryDTO';
import { Result } from "../core/logic/Result";

@Service({ name: config.controllers.complementaryTaskCategory.name })
export default class ComplementaryTaskCategoryController implements IComplementaryTaskCategoryController {
    constructor(
        // Injects the category service instance
        @Inject(config.services.complementaryTaskCategory.name) private categoryServiceInstance : IComplementaryTaskCategoryService
    ) {}

    /**
     * POST /complementary-tasks/categories
     * Creates a new category (e.g., Maintenance, Cleaning).
     */
    public async createCategory(req: Request, res: Response, next: NextFunction) {
        try {
            const categoryOrError = await this.categoryServiceInstance.createCategory(req.body as IComplementaryTaskCategoryDTO) as Result<IComplementaryTaskCategoryDTO>;

            if (categoryOrError.isFailure) {
                return res.status(402).send(categoryOrError.errorValue());
            }

            const categoryDTO = categoryOrError.getValue();
            return res.json(categoryDTO).status(201);
        }
        catch (e) {
            return next(e);
        }
    };

    /**
     * GET /complementary-tasks/categories
     * Retrieves all available task categories.
     */
    public async listAll(req: Request, res: Response, next: NextFunction) {
        try {
            const categoriesOrError = await this.categoryServiceInstance.listAll() as Result<IComplementaryTaskCategoryDTO[]>;

            if (categoriesOrError.isFailure) {
                return res.status(404).send(categoriesOrError.errorValue());
            }

            return res.json(categoriesOrError.getValue()).status(200);
        }
        catch (e) {
            return next(e);
        }
    };
}