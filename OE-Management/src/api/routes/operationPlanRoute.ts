import { Router } from 'express';
import { previewDailyPlanController } from '../../controllers/operationPlanController';
import { previewDailyPlanValidator } from '../../dataschema/operationPlanSchema';

/**
 * Rotas relacionadas com Operation Plans no módulo OEM.
 */
export default function operationPlanRoute(app: Router) {
    const route = Router();

    app.use('/operation-plans', route);

    /**
     * Gera uma pré-visualização de Operation Plans para um dia específico.
     * O plano é calculado no módulo de Planning e devolvido ao cliente.
     */
    route.post(
        '/preview-daily',
        previewDailyPlanValidator,
        previewDailyPlanController
    );
}

