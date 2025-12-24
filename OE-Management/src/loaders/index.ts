import mongooseLoader from './mongooseLoader';
import expressLoader from './expressLoader';
import swaggerLoader from './swaggerLoader';
import dependencyInjectorLoader from './dependencyInjectorLoader';
import Logger from './logger';
import config from '../config';

export default async function loaders({expressApp}: { expressApp: any }): Promise<void> {
    await mongooseLoader();
    Logger.info('OEM DB connected');

    // 1. Schemas (Mongoose)
    const operationPlansSchema = {
        name: 'operationPlansSchema', 
        schema: '../persistence/schemas/operationPlansSchema',
    };
    
    const complementaryTaskSchema = {
        name: 'complementaryTaskSchema',
        schema: '../persistence/schemas/complementaryTaskSchema',
    };

    const complementaryTaskCategorySchema = {
        name: 'complementaryTaskCategorySchema',
        schema: '../persistence/schemas/complementaryTaskCategorySchema',
    };

    // 2. Repositories
    const operationPlansRepo = {
        name: config.repos.operationPlans.name,
        path: '../repos/operationPlansRepo',
    };

    const complementaryTaskRepo = {
        name: config.repos.complementaryTask.name,
        path: '../repos/complementaryTaskRepo',
    };

    const complementaryTaskCategoryRepo = {
        name: config.repos.complementaryTaskCategory.name,
        path: '../repos/complementaryTaskCategoryRepo',
    };

    // 3. Services
    const operationPlansService = {
        name: config.services.operationPlans.name,
        path: '../services/operationPlansService',
    };
    
    const complementaryTaskService = {
        name: config.services.complementaryTask.name,
        path: '../services/complementaryTaskService',
    };

    const complementaryTaskCategoryService = {
        name: config.services.complementaryTaskCategory.name,
        path: '../services/complementaryTaskCategoryService',
    };

    // 4. Controllers
    const operationPlansController = {
        name: config.controllers.operationPlans.name,
        path: '../controllers/operationPlansController',
    };
    
    const complementaryTaskController = {
        name: config.controllers.complementaryTask.name,
        path: '../controllers/complementaryTaskController',
    };
    
    const complementaryTaskCategoryController = {
        name: config.controllers.complementaryTaskCategory.name,
        path: '../controllers/complementaryTaskCategoryController',
    };

    // 5. Dependency Injectores
    await dependencyInjectorLoader({
        schemas: [
            
            operationPlansSchema,
            complementaryTaskSchema,
            complementaryTaskCategorySchema
        ],
        repos: [
            operationPlansRepo,
            complementaryTaskRepo,
            complementaryTaskCategoryRepo
        ],
        services: [
            operationPlansService,
            complementaryTaskService,
            complementaryTaskCategoryService
        ],
        controllers: [
            operationPlansController,
            complementaryTaskController,
            complementaryTaskCategoryController
        ]
    });
    Logger.info('DI container loaded');

    swaggerLoader({app: expressApp});
    Logger.info('Swagger docs loaded');

    expressLoader({app: expressApp});
    Logger.info('Express loaded');
}