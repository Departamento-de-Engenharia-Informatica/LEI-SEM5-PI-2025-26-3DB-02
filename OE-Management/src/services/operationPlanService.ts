// Serviço de Operation Plans.
// Mantém preview (sem persistência) e adiciona criação com persistência.

import Logger from '../loaders/logger';
import { IPlanningClient } from './IRepos/IPlanningClient';
import { PlanningAlgorithm } from './planningClient';
import { DailyPlanDto } from '../dataschema/operationPlanDto';
import { IOperationPlanService } from './IServices/IOperationPlanService';
import { IOperationPlanRepo } from '../persistence/repos/IRepos/IOperationPlanRepo';
import { OperationPlan } from '../domain/operationPlan/OperationPlan';
import { OperationPlanMap } from '../mappers/OperationPlanMap';
import { IOperationPlanDTO } from '../dto/IOperationPlanDTO';

export class OperationPlanService implements IOperationPlanService {
    private readonly planningClient: IPlanningClient;
    private readonly repo: IOperationPlanRepo;

    /**
     * Injeção por construtor, alinhada com o projeto base.
     */
    constructor(planningClient: IPlanningClient, repo: IOperationPlanRepo) {
        this.planningClient = planningClient;
        this.repo = repo;
    }

    /**
     * Gera um preview de plano diário chamando o Planning.
     * Não existe persistência neste método.
     */
    async previewDaily(date: string, algorithm: PlanningAlgorithm, auth?: string): Promise<DailyPlanDto> {
        Logger.info(`Preview Operation Plan, date=${date}, algorithm=${algorithm}`);
        return this.planningClient.callDaily(date, algorithm, auth);
    }

    /**
     * Gera um plano no Planning e persiste no MongoDB do OEM.
     */
    async createDaily(date: string, algorithm: PlanningAlgorithm, auth?: string): Promise<IOperationPlanDTO> {
        Logger.info(`Create Operation Plan, date=${date}, algorithm=${algorithm}`);

        const plan = await this.planningClient.callDaily(date, algorithm, auth);

        const opOrError = OperationPlan.create(date, plan, algorithm);
        if (opOrError.isFailure) {
            throw new Error(opOrError.errorValue());
        }

        const saved = await this.repo.save(opOrError.getValue());
        return OperationPlanMap.toDTO(saved);
    }

    /**
     * Obtém um Operation Plan persistido pelo id.
     */
    async getById(id: string): Promise<IOperationPlanDTO | null> {
        const found = await this.repo.findById(id);
        if (!found) return null;
        return OperationPlanMap.toDTO(found);
    }

    /**
     * Lista Operation Plans persistidos.
     */
    async list(): Promise<IOperationPlanDTO[]> {
        const all = await this.repo.findAll();
        return all.map(OperationPlanMap.toDTO);
    }
}

