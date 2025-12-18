/**
 * Interface do cliente de comunicação com o módulo Planning.
 * Permite trocar implementação sem afetar o domínio/aplicação.
 */
import { DailyPlanDto } from '../../dataschema/operationPlanDto';
import { PlanningAlgorithm } from '../planningClient';

export interface IPlanningClient {
    callDaily(
        date: string,
        algorithm: PlanningAlgorithm,
        auth?: string
    ): Promise<DailyPlanDto>;
}
