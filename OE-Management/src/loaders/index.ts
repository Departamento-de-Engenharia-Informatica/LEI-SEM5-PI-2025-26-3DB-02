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
    const complementaryTaskSchema = {
        name: 'complementaryTaskSchema',
        schema: '../persistence/schemas/complementaryTaskSchema',
    };

    const complementaryTaskCategorySchema = {
        name: 'complementaryTaskCategorySchema',
        schema: '../persistence/schemas/complementaryTaskCategorySchema',
    };

    // 2. Repositories
    const complementaryTaskRepo = {
        name: config.repos.complementaryTask.name,
        path: '../repos/complementaryTaskRepo',
    };

    const complementaryTaskCategoryRepo = {
        name: config.repos.complementaryTaskCategory.name,
        path: '../repos/complementaryTaskCategoryRepo',
    };

    // 3. Services
    const complementaryTaskService = {
        name: config.services.complementaryTask.name,
        path: '../services/complementaryTaskService',
    };

    const complementaryTaskCategoryService = {
        name: config.services.complementaryTaskCategory.name,
        path: '../services/complementaryTaskCategoryService',
    };

    // 4. Controllers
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
            complementaryTaskSchema,
            complementaryTaskCategorySchema
        ],
        repos: [
            complementaryTaskRepo,
            complementaryTaskCategoryRepo
        ],
        services: [
            complementaryTaskService,
            complementaryTaskCategoryService
        ],
        controllers: [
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