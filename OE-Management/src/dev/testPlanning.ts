// Teste de comunicação entre OEM e Planning (ver se recebe um DailyPlanDto válido) 
import 'reflect-metadata';
import { callPlanningDaily } from '../services/planningClient';

async function main() {
    const date = '2025-12-12'; // Verificar

    // Dev auth, usa email ou username
    const devAuth = 'operator@example.com';

    const plan = await callPlanningDaily(date, 'heuristic', devAuth); // Verificar
    console.log(JSON.stringify(plan, null, 2));
}

main().catch(console.error);
