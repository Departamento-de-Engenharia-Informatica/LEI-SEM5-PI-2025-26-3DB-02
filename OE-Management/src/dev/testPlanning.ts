/**
 * Script simples para testar a comunicação OEM -> Planning.
 * Serve para validar rapidamente autenticação, endpoints e payloads,
 * sem arrancar o servidor Express.
 */

import 'reflect-metadata';
import { Container } from 'typedi';
import dependencyInjectorLoader from '../loaders/dependencyInjectorLoader';
import { PlanningClient } from '../services/planningClient';

async function main(): Promise<void> {
    // Inicializa o contentor DI (regista PlanningClient e restantes serviços necessários)
    await dependencyInjectorLoader();

    const date = '2025-12-16';
    const devAuth = 'operator@example.com';

    const client = Container.get<IPlanningClient>('planning.client');
    const plan = await client.callDaily(date, 'heuristic', devAuth);

    console.log(JSON.stringify(plan, null, 2));
}

main().catch(console.error);

