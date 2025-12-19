/**
 * Registo central de dependências no container TypeDI.
 *
 * Este ficheiro é responsável por:
 *  - Associar interfaces a implementações concretas
 *  - Resolver dependências entre serviços
 *  - Preparar o container para uso pelos controllers
 *
 * Segue o padrão arquitetural do projeto base fornecido.
 */

import { Container } from 'typedi';
import { PlanningClient } from '../services/planningClient';
import { IPlanningClient } from '../services/IRepos/IPlanningClient';
import { OperationPlanRepo } from '../persistence/repos/operationPlanRepo';
import { IOperationPlanRepo } from '../persistence/repos/IRepos/IOperationPlanRepo';
import { OperationPlanService } from '../services/operationPlanService';
import { IOperationPlanService } from '../services/IServices/IOperationPlanService';

export default async function dependencyInjectorLoader(): Promise<void> {
    Container.set<IPlanningClient>('planning.client', new PlanningClient());
    Container.set<IOperationPlanRepo>('operationPlan.repo', new OperationPlanRepo());

    Container.set<IOperationPlanService>(
        'operationPlan.service',
        new OperationPlanService(
            Container.get<IPlanningClient>('planning.client'),
            Container.get<IOperationPlanRepo>('operationPlan.repo')
        )
    );
}

