/**
 * DTO de Operation Plan para o OEM.
 * Neste passo, é usado para preview, e no passo seguinte para persistência.
 */
import { DailyPlanDto } from '../dataschema/operationPlanDto';
import { OperationPlanMeta } from '../domain/operationPlan/OperationPlanMeta';

export interface IOperationPlanDTO {
    meta: OperationPlanMeta;
    plan: DailyPlanDto;
}
