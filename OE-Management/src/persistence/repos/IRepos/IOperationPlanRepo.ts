// Contrato do repositório de Operation Plans.

import { OperationPlan } from '../../../domain/operationPlan/OperationPlan';
import { OperationPlanId } from '../../../domain/operationPlan/OperationPlanId';

export interface IOperationPlanRepo {
    save(op: OperationPlan): Promise<OperationPlan>;
    findById(id: OperationPlanId | string): Promise<OperationPlan | null>;
    findAll(): Promise<OperationPlan[]>;
}