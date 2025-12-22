/**
 * Interface for the ComplementaryTask Controller.
 * Defines the contract for managing the lifecycle and queries of complementary tasks.
 */
import { Request, Response, NextFunction } from 'express';

export default interface IComplementaryTaskController {
    /**
     * Handles the creation of a new complementary task.
     * Expects task data in the request body.
     */
    createTask(req: Request, res: Response, next: NextFunction);

    /**
     * Handles requests to list tasks.
     * Typically supports filtering through query parameters (e.g., status, vveId).
     */
    listTasks(req: Request, res: Response, next: NextFunction);

    /**
     * Handles updates to an existing complementary task.
     * Usually used for updating status or task details.
     */
    updateTask(req: Request, res: Response, next: NextFunction);

    /**
     * Handles specialized queries to retrieve tasks that are currently
     * ongoing and have a significant impact on operations.
     */
    getOngoingImpactful(req: Request, res: Response, next: NextFunction);
}