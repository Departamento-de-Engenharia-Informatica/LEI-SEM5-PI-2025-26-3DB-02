import { Request, Response, NextFunction } from 'express';
import { previewDailyOperationPlan } from '../services/operationPlanService';
import { PlanningAlgorithm } from '../services/planningClient';

/**
 * Controller responsável por gerar uma pré-visualização
 * de um Operation Plan diário.
 */
export async function previewDailyPlanController(
    req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        const { date, algorithm, auth } = req.body as {
            date: string;
            algorithm: PlanningAlgorithm;
            auth?: string;
        };

        // Aceita autenticação no body (auth) ou no header Authorization
        const headerAuth = typeof req.headers.authorization === 'string'
            ? req.headers.authorization
            : undefined;

        const bodyAuth = typeof auth === 'string' ? auth.trim() : undefined;

        // Usa a auth do body se vier preenchida, senão usa o header
        const authToUse = bodyAuth && bodyAuth.length > 0 ? bodyAuth : headerAuth;

        const plan = await previewDailyOperationPlan(date, algorithm, authToUse);
        return res.status(200).json(plan);
    } catch (error) {
        return next(error);
    }
}
