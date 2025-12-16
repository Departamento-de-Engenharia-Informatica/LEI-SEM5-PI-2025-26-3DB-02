import logger from '../loaders/logger';
import { callPlanningDaily, PlanningAlgorithm } from './planningClient';
import { DailyPlanDto } from '../dataschema/operationPlanDto';

/**
 * Gera um plano diário de operações recorrendo ao módulo de Planning.
 *
 * Esta função apenas obtém o plano e devolve o resultado,
 * não faz qualquer persistência na base de dados.
 */
export async function previewDailyOperationPlan(
    date: string,
    algorithm: PlanningAlgorithm,
    auth?: string
): Promise<DailyPlanDto> {

    logger.info(
        `Pedido de pré-visualização de Operation Plan, date=${date}, algorithm=${algorithm}`
    );

    return await callPlanningDaily(date, algorithm, auth);
}
