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
import { OperationPlanService } from '../services/operationPlanService';
import { IPlanningClient } from '../services/IRepos/IPlanningClient';
import { IOperationPlanService } from '../services/IServices/IOperationPlanService';

export default async function dependencyInjectorLoader(): Promise<void> {
    /**
     * Registo do cliente de Planning.
     * Implementa a interface IPlanningClient.
     */
    Container.set<IPlanningClient>(
        'planning.client',
        new PlanningClient()
    );

    /**
     * Registo do serviço de Operation Plans.
     * Recebe o cliente de Planning por injeção de dependência.
     */
    Container.set<IOperationPlanService>(
        'operationPlan.service',
        new OperationPlanService(
            Container.get<IPlanningClient>('planning.client')
        )
    );
}
