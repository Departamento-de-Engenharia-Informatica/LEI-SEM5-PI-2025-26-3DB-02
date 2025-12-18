/**
 * Interface do repositório de Operation Plans.
 * Será implementada quando a persistência for feita.
 */
import { OperationPlan } from '../../../domain/operationPlan/OperationPlan';

export interface IOperationPlanRepo {
    save(plan: OperationPlan): Promise<void>;
}
