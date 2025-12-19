// Contrato do serviço de Operation Plans.

import { DailyPlanDto } from '../../dataschema/operationPlanDto';
import { PlanningAlgorithm } from '../planningClient';
import { IOperationPlanDTO } from '../../dto/IOperationPlanDTO';

export interface IOperationPlanService {
    previewDaily(date: string, algorithm: PlanningAlgorithm, auth?: string): Promise<DailyPlanDto>;
    createDaily(date: string, algorithm: PlanningAlgorithm, auth?: string): Promise<IOperationPlanDTO>;
    getById(id: string): Promise<IOperationPlanDTO | null>;
    list(): Promise<IOperationPlanDTO[]>;
}

