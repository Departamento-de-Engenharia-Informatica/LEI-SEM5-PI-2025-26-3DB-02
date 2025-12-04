// Ponto central para carregar DB, Express e Swagger.
import { Application } from 'express';
import mongooseLoader from './mongoose';
import expressLoader from './express';
import swaggerLoader from './swagger';
import Logger from './logger';

export interface LoaderArgs {
    expressApp: Application;
}

export default async function loaders({ expressApp }: LoaderArgs): Promise<void> {
    await mongooseLoader();
    Logger.info('OEM DB connected');

    expressLoader({ app: expressApp });
    Logger.info('Express loaded');

    swaggerLoader({ app: expressApp });
    Logger.info('Swagger docs loaded');
}
