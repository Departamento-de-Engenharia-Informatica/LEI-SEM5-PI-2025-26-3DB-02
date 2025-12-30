/**
 * Dependency Injector Loader
 * * This module is responsible for dynamically loading and registering
 * all application layers (Schemas, Repositories, Services, and Controllers)
 * into the TypeDI Container.
 * * It follows the project's architectural pattern to ensure that
 * dependencies are resolved automatically during runtime.
 */

import { Container } from 'typedi';
import Logger from './logger';

export default ({ schemas, repos, services, controllers }: {
    schemas: { name: string; schema: string }[],
    repos: { name: string; path: string }[],
    services: { name: string; path: string }[],
    controllers: { name: string; path: string }[]
}) => {
    try {
        /**
         * 1. Load Mongoose Schemas
         * Registers the persistence schemas so they can be injected into Repositories.
         */
        schemas.forEach(m => {
            const schema = require(m.schema).default;
            Container.set(m.name, schema);
        });

        /**
         * 2. Load Repositories
         * Dynamically requires the repo module and sets the instance in the container.
         */
        repos.forEach(m => {
            Container.set(m.name, Container.get(m.class));
        });

        /**
         * 3. Load Services
         * Dynamically requires the service module and sets the instance in the container.
         */
        services.forEach(m => {
            Container.set(m.name, Container.get(m.class));
        });

        /**
         * 4. Load Controllers
         * Ensures controllers are initialized and mapped to their identifiers for routing.
         */
        controllers.forEach(m => {
            Container.set(m.name, Container.get(m.class));
        });

        Logger.info('All dependencies successfully injected into the container');

    } catch (e) {
        Logger.error('Error on dependency injector loader: ' + e.stack);
        throw e;
    }
};