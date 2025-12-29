/**
 * Interface for the ComplementaryTaskCategory Controller.
 * Defines the contract for administrative operations related to task categories.
 */
import { Request, Response, NextFunction } from 'express';

export default interface IComplementaryTaskCategoryController {
    /**
     * Handles the creation of a new task category (e.g., Maintenance, Logistics).
     */
    createCategory(req: Request, res: Response, next: NextFunction);

    /**
     * Handles requests to retrieve all available task categories.
     */
    listAll(req: Request, res: Response, next: NextFunction);

    /**
     * Retrieves a category by its code.
     */
    getByCode(req: Request, res: Response, next: NextFunction): Promise<Response | void>;

    /**
     * Updates an existing category.
     */
    updateCategory(req: Request, res: Response, next: NextFunction): Promise<Response | void>;

    /**
     * Deletes a category by code.
     */
    deleteCategory(req: Request, res: Response, next: NextFunction): Promise<Response | void>;
}