// DTO exposto pela API OEM para Operation Plans persistidos.

import { DailyPlanDto } from '../dataschema/operationPlanDto';

export interface IOperationPlanDTO {
    id: string;
    date: string;
    algorithm: string;
    generatedAt: string;
    plan: DailyPlanDto;
}

