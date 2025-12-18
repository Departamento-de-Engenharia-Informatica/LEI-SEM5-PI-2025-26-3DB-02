/**
 * Interface do controller de Operation Plans.
 */
import { Request, Response, NextFunction } from 'express';

export interface IOperationPlanController {
    previewDaily(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void>;
}
