/**
 * Entrada da API.
 * Regista todas as rotas do serviço OEM.
 */

import { Router } from 'express';
import healthRoute from './routes/healthRoute';
import operationPlanRoute from './routes/operationPlanRoute';

export default function apiRoot(): Router {
    const app = Router();

    healthRoute(app);
    
    // !!! adicionar as rotas depois(operation-plans, vves, incidents, ...)
    operationPlanRoute(app);
    
    
    return app;
}
