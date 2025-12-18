/**
 * Controller de Operation Plans.
 *
 * Responsabilidades:
 *  - Validar e interpretar dados do pedido HTTP (já validados pelo celebrate)
 *  - Resolver autenticação (body ou header)
 *  - Delegar a execução ao serviço
 */

import { Request, Response, NextFunction } from 'express';
import { Container } from 'typedi';
import { PlanningAlgorithm } from '../services/planningClient';
import { IOperationPlanService } from '../services/IServices/IOperationPlanService';

/**
 * Endpoint para gerar uma pré-visualização de Operation Plans de um dia.
 *
 * Autenticação:
 *  - Pode vir no body (campo auth), útil em DEV
 *  - Pode vir no header Authorization, útil em DEV e obrigatório em PROD
 */
export async function previewDailyPlanController(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const { date, algorithm, auth } = req.body as {
            date: string;
            algorithm: PlanningAlgorithm;
            auth?: string;
        };

        const headerAuth = typeof req.headers.authorization === 'string'
            ? req.headers.authorization
            : undefined;

        const bodyAuth = typeof auth === 'string' ? auth.trim() : undefined;

        const authToUse = bodyAuth && bodyAuth.length > 0 ? bodyAuth : headerAuth;

        const svc = Container.get<IOperationPlanService>('operationPlan.service');
        const plan = await svc.previewDaily(date, algorithm, authToUse);

        res.status(200).json(plan);
    } catch (error) {
        next(error);
    }
}

