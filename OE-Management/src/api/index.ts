/**
 * Entrada da API.
 * Regista todas as rotas do serviço OEM.
 */

import { Router } from 'express';
import healthRoute from './routes/healthRoute';
import operationPlansRoute from './routes/operationPlansRoute';
import complementaryTaskRoute from './routes/complementaryTaskRoute';

export default () => {
    const app = Router();

    healthRoute(app);
    operationPlansRoute(app);
    complementaryTaskRoute(app);

    return app;
}