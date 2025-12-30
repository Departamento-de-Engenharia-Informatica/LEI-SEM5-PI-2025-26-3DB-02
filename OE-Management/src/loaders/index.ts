import mongooseLoader from './mongooseLoader';
import expressLoader from './expressLoader';
import swaggerLoader from './swaggerLoader';
import dependencyInjectorLoader from './dependencyInjectorLoader';
import Logger from './logger';
import config from '../config';
import OperationPlansService from '../services/operationPlansService';
import ComplementaryTaskService from '../services/complementaryTaskService';
import ComplementaryTaskCategoryService from '../services/complementaryTaskCategoryService';
import VVEService from '../services/vveService';
import OperationPlansController from '../controllers/operationPlansController';
import ComplementaryTaskController from '../controllers/complementaryTaskController';
import ComplementaryTaskCategoryController from '../controllers/complementaryTaskCategoryController';
import VVEController from '../controllers/vveController';
import OperationPlansRepo from '../repos/operationPlansRepo';
import ComplementaryTaskRepo from '../repos/complementaryTaskRepo';
import ComplementaryTaskCategoryRepo from '../repos/complementaryTaskCategoryRepo';
import VVERepo from '../repos/vveRepo';

export default async function loaders({expressApp}: { expressApp: any }): Promise<void> {
    await mongooseLoader();
    Logger.info('OEM DB connected');

    // 1. Schemas
    const schemas = [
        { name: 'operationPlansSchema', schema: '../persistence/schemas/operationPlansSchema' },
        { name: 'complementaryTaskSchema', schema: '../persistence/schemas/complementaryTaskSchema' },
        { name: 'complementaryTaskCategorySchema', schema: '../persistence/schemas/complementaryTaskCategorySchema' },
        { name: 'vveSchema', schema: '../persistence/schemas/vesselVisitExecutionSchema' }
    ];

    // 2. Repositories
    const repos = [
        { name: config.repos.operationPlans.name, class: OperationPlansRepo },
        { name: config.repos.complementaryTask.name, class: ComplementaryTaskRepo },
        { name: config.repos.complementaryTaskCategory.name, class: ComplementaryTaskCategoryRepo },
        { name: config.repos.vve.name, class: VVERepo }
    ];

    // 3. Service
    const services = [
        { name: config.services.operationPlans.name, class: OperationPlansService },
        { name: config.services.complementaryTask.name, class: ComplementaryTaskService },
        { name: config.services.complementaryTaskCategory.name, class: ComplementaryTaskCategoryService },
        { name: config.services.vve.name, class: VVEService }
    ];

    // 4. Controllers
    const controllers = [
        { name: config.controllers.operationPlans.name, class: OperationPlansController },
        { name: config.controllers.complementaryTask.name, class: ComplementaryTaskController },
        { name: config.controllers.complementaryTaskCategory.name, class: ComplementaryTaskCategoryController },
        { name: config.controllers.vve.name, class: VVEController }
    ];

    // 5. Dependency Injector
    await dependencyInjectorLoader({
        schemas,
        repos,
        services,
        controllers
    });
    Logger.info('DI container loaded');

    swaggerLoader({app: expressApp});
    Logger.info('Swagger docs loaded');

    expressLoader({app: expressApp});
    Logger.info('Express loaded');
}