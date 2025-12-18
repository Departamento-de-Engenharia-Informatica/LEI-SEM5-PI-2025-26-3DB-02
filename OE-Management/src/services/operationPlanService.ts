/**
 * Serviço de Operation Plans.
 *
 * Responsabilidades:
 *  - Orquestrar o caso de uso de pré-visualização de planos diários
 *  - Delegar a geração do plano ao módulo Planning
 *
 * Nota:
 *  - A persistência será introduzida depois, com entidade e repositório.
 */

import Logger from '../loaders/logger';
import { DailyPlanDto } from '../dataschema/operationPlanDto';
import { PlanningAlgorithm } from './planningClient';
import { IOperationPlanService } from './IServices/IOperationPlanService';
import { IPlanningClient } from './IRepos/IPlanningClient';

export class OperationPlanService implements IOperationPlanService {
    /**
     * Cliente do Planning, injectado para desacoplar implementações.
     */
    constructor(private readonly planningClient: IPlanningClient) {}

    /**
     * Gera um preview de plano diário chamando o Planning.
     *
     * @param date Dia alvo (YYYY-MM-DD).
     * @param algorithm Algoritmo a executar no Planning.
     * @param auth JWT (Bearer) ou modo DEV (email ou username).
     */
    async previewDaily(
        date: string,
        algorithm: PlanningAlgorithm,
        auth?: string
    ): Promise<DailyPlanDto> {
        Logger.info(`Pedido de pré-visualização de Operation Plan, date=${date}, algorithm=${algorithm}`);
        return this.planningClient.callDaily(date, algorithm, auth);
    }
}
