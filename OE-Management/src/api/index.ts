/**
 * Entrada da API.
 * Regista todas as rotas do serviço OEM.
 */

import { Router } from 'express';
import healthRoute from './routes/healthRoute';
import operationPlanRoute from './routes/operationPlanRoute';
import complementaryTaskRoute from './routes/complementaryTaskRoute';

export default () => {
    const app = Router();

    healthRoute(app);
    operationPlanRoute(app);
    complementaryTaskRoute(app);

    return app;
}