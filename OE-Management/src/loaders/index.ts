import mongooseLoader from './mongooseLoader';
import expressLoader from './expressLoader';
import swaggerLoader from './swaggerLoader';
import dependencyInjectorLoader from './dependencyInjectorLoader';
import Logger from './logger';
import config from '../config';

// Existing services
import OperationPlansService from '../services/operationPlansService';
import ComplementaryTaskService from '../services/complementaryTaskService';
import ComplementaryTaskCategoryService from '../services/complementaryTaskCategoryService';
import VVEService from '../services/vveService';

// Incident services
import IncidentsService from '../services/incidentsService';
import IncidentTypesService from '../services/incidentTypesService';

// Existing controllers
import OperationPlansController from '../controllers/operationPlansController';
import ComplementaryTaskController from '../controllers/complementaryTaskController';
import ComplementaryTaskCategoryController from '../controllers/complementaryTaskCategoryController';
import VVEController from '../controllers/vveController';

// Incident controllers
import IncidentsController from '../controllers/incidentsController';
import IncidentTypesController from '../controllers/incidentTypesController';

// Existing repositories
import OperationPlansRepo from '../repos/operationPlansRepo';
import ComplementaryTaskRepo from '../repos/complementaryTaskRepo';
import ComplementaryTaskCategoryRepo from '../repos/complementaryTaskCategoryRepo';
import VVERepo from '../repos/vveRepo';

// Incident repositories
import IncidentsRepo from '../repos/incidentsRepo';
import IncidentTypesRepo from '../repos/incidentTypesRepo';

export default async function loaders({ expressApp }: { expressApp: any }): Promise<void> {
    await mongooseLoader();
    Logger.info('OEM DB connected');

    // 1. Schemas
    const schemas = [
        { name: 'operationPlansSchema', schema: '../persistence/schemas/operationPlansSchema' },
        { name: 'complementaryTaskSchema', schema: '../persistence/schemas/complementaryTaskSchema' },
        { name: 'complementaryTaskCategorySchema', schema: '../persistence/schemas/complementaryTaskCategorySchema' },
        { name: 'vveSchema', schema: '../persistence/schemas/vesselVisitExecutionSchema' },
        { name: 'incidentsSchema', schema: '../persistence/schemas/incidentsSchema' },
        { name: 'incidentTypesSchema', schema: '../persistence/schemas/incidentTypesSchema' }
    ];

    // 2. Repositories
    const repos = [
        { name: config.repos.operationPlans.name, class: OperationPlansRepo },
        { name: config.repos.complementaryTask.name, class: ComplementaryTaskRepo },
        { name: config.repos.complementaryTaskCategory.name, class: ComplementaryTaskCategoryRepo },
        { name: config.repos.vve.name, class: VVERepo },
        { name: config.repos.incidents.name, class: IncidentsRepo },
        { name: config.repos.incidentTypes.name, class: IncidentTypesRepo }
    ];

    // 3. Services
    const services = [
        { name: config.services.operationPlans.name, class: OperationPlansService },
        { name: config.services.complementaryTask.name, class: ComplementaryTaskService },
        { name: config.services.complementaryTaskCategory.name, class: ComplementaryTaskCategoryService },
        { name: config.services.vve.name, class: VVEService },
        { name: config.services.incidents.name, class: IncidentsService },
        { name: config.services.incidentTypes.name, class: IncidentTypesService }
    ];

    // 4. Controllers
    const controllers = [
        { name: config.controllers.operationPlans.name, class: OperationPlansController },
        { name: config.controllers.complementaryTask.name, class: ComplementaryTaskController },
        { name: config.controllers.complementaryTaskCategory.name, class: ComplementaryTaskCategoryController },
        { name: config.controllers.vve.name, class: VVEController },
        { name: config.controllers.incidents.name, class: IncidentsController },
        { name: config.controllers.incidentTypes.name, class: IncidentTypesController }
    ];

    // 5. Dependency Injector
    await dependencyInjectorLoader({
        schemas,
        repos,
        services,
        controllers
    });
    Logger.info('DI container loaded');

    // 6. Swagger & Express
    swaggerLoader({ app: expressApp });
    Logger.info('Swagger docs loaded');

    expressLoader({ app: expressApp });
    Logger.info('Express loaded');
}
