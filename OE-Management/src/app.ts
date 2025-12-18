// Entry point do serviço OEM. Cria a app Express, carrega loaders e arranca o servidor.

import 'reflect-metadata'; // para typedi no futuro, se for preciso
import express from 'express';
import config from './config';
import Logger from './loaders/logger';
import loaders from './loaders';

async function startServer(): Promise<void> {
    const app = express();

    // carrega DB, Express, Swagger, etc.
    await loaders({ expressApp: app });

    app.listen(config.port, (err?: unknown) => {
        if (err) {
            Logger.error('Error starting OEM service', { err });
            process.exit(1);
        }
        Logger.info(`OEM service listening on port ${config.port}`);
    });
}

startServer();
