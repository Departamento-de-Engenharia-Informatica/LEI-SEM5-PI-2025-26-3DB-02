// Teste de comunicação entre OEM e Planning (ver se recebe um DailyPlanDto válido) 
import 'reflect-metadata';
import { callPlanningDaily } from '../services/planningClient';

async function main() {
    const date = process.env.TEST_DATE ?? '2025-12-16'; // Atualizar data para ser alguma data válida!!!
    const algorithm = (process.env.TEST_ALGO ?? 'heuristic') as 'optimal' | 'heuristic'; // Verificar
    const devAuth = process.env.TEST_AUTH ?? 'operator@example.com'; // Dev auth, usa email ou username

    const plan = await callPlanningDaily(date, algorithm, devAuth);
    console.log(JSON.stringify(plan, null, 2));
}

main().catch(console.error);
