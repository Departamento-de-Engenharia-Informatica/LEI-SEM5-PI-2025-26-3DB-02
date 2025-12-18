// Loader principal. Inicializa MongoDB, DI, Express e Swagger.

import mongooseLoader from './mongooseLoader';
import expressLoader from './expressLoader';
import swaggerLoader from './swaggerLoader';
import dependencyInjectorLoader from './dependencyInjectorLoader';
import Logger from './logger';

export default async function loaders({ expressApp }: { expressApp: any }): Promise<void> {
    await mongooseLoader();
    Logger.info('OEM DB connected');
    
    await dependencyInjectorLoader();
    Logger.info('DI container loaded');

    swaggerLoader({ app: expressApp });
    Logger.info('Swagger docs loaded');
    
    expressLoader({ app: expressApp });
    Logger.info('Express loaded');
}
