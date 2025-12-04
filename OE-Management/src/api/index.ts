// Regista os grupos de rotas da API OEM.
import { Router } from 'express';
import healthRoute from './routes/healthRoute';

export default function apiRoot(): Router {
    const app = Router();

    healthRoute(app);
    // !!! adicionar as rotas depois(operation-plans, vves, incidents, ...)
    
    return app;
}
