/**
 * Interface do serviço de Operation Plans.
 * Define os casos de uso disponíveis no OEM.
 */
import { DailyPlanDto } from '../../dataschema/operationPlanDto';
import { PlanningAlgorithm } from '../planningClient';

export interface IOperationPlanService {
    previewDaily(
        date: string,
        algorithm: PlanningAlgorithm,
        auth?: string
    ): Promise<DailyPlanDto>;
}
