/**
 * OEM Service entry point.
 *
 * This module is responsible for initializing and starting the OEM
 * (Operations & Execution Management) service.
 *
 * Responsibilities:
 * - Parse command line arguments to detect bootstrap mode
 * - Initialize the Express application
 * - Load all infrastructure dependencies (MongoDB, DI container, Swagger, routes, etc.)
 * - Execute the bootstrap workflow when requested
 * - Start the HTTP server in normal execution mode
 * - Handle graceful shutdown signals
 */

import 'reflect-metadata';
import express from 'express'; 
import config from './config';
import Logger from './loaders/logger';
import loaders from './loaders';
import { bootstrapOrchestrator } from './bootstrap/BootstrapOrchestrator';
import mongoose from 'mongoose';

/**
 * Main application entry point.
 *
 * This function initializes the Express app, loads all required infrastructure
 * components, and decides whether to run in bootstrap mode or normal server mode.
 */
async function main(): Promise<void> {
    const argsSet = toArgsSet(process.argv.slice(2));
    const app = express();

    /**
     * Load all application dependencies:
     * - Database connection
     * - Dependency Injection container
     * - Express middlewares and routes
     * - Swagger documentation
     */
    await loaders({ expressApp: app });

    /**
     * If the application was started with the `--bootstrap` flag,
     * run the bootstrap workflow and terminate the process afterwards.
     */
    if (isBootstrapMode(argsSet)) {
        const exitCode = await runBootstrapWorkflowAsync();
        setTimeout(() => process.exit(exitCode), 0);
        return;
    }

    /**
     * Normal application startup.
     */
    printAppStartBanner();

    const server = app.listen(config.port, (err?: unknown) => {
        if (err) {
            Logger.error('Error starting OEM service', { err });
            process.exit(1);
        }

        Logger.info(`OEM service listening on port ${config.port}`);
        Logger.info(`API documentation available at http://localhost:${config.port}/api/oem/docs/`);
    });

    registerShutdownHooks(server);
}

/**
 * Converts raw command line arguments into a normalized set.
 *
 * @param args Raw command line arguments
 * @returns A set of lowercase arguments
 */
function toArgsSet(args: string[]): Set<string> {
    return new Set(args.map(a => a.toLowerCase()));
}

/**
 * Determines whether the application is running in bootstrap mode.
 *
 * @param argsSet Normalized command line arguments
 * @returns True if bootstrap mode is enabled
 */
function isBootstrapMode(argsSet: Set<string>): boolean {
    return argsSet.has('--bootstrap');
}

/**
 * Executes the bootstrap workflow.
 *
 * This workflow initializes core system data required for the OEM service
 * and shuts down all resources once completed.
 *
 * @returns Exit code indicating success (0) or failure (1)
 */
async function runBootstrapWorkflowAsync(): Promise<number> {
    printBootstrapHeader();
    const start = Date.now();

    try {
        await bootstrapOrchestrator.run();
        printBootstrapSuccess(Date.now() - start);
        return 0;
    } catch (e) {
        printBootstrapFailure(e, Date.now() - start);
        return 1;
    } finally {
        printBootstrapFooter();

        /**
         * Ensure MongoDB connection is properly closed after bootstrap execution.
         */
        try {
            if (mongoose.connection.readyState !== 0) {
                Logger.info('Closing MongoDB connection');
                await mongoose.disconnect();
                Logger.info('MongoDB connection closed');
            }
        } catch (e) {
            Logger.error('Error closing MongoDB connection', { err: e });
        }
    }
}

/**
 * Registers graceful shutdown handlers for system signals.
 *
 * @param server HTTP server instance
 */
function registerShutdownHooks(server: any): void {
    const shutdown = async (signal: string) => {
        Logger.info('');
        Logger.info('------------------------------------');
        Logger.info('     Shutting down OEM service        ');
        Logger.info(`   Time: ${new Date().toISOString()}`);
        Logger.info('------------------------------------');
        Logger.info('');

        try {
            if (mongoose.connection.readyState !== 0) {
                Logger.info('Closing MongoDB connection');
                await mongoose.disconnect();
                Logger.info('MongoDB connection closed');
            }
        } catch (e) {
            Logger.error('Error closing MongoDB connection', { err: e });
        }

        server.close(() => {
            Logger.info('HTTP server closed');
            process.exit(0);
        });

        setTimeout(() => {
            Logger.error('Forced shutdown, server did not close in time');
            process.exit(1);
        }, 3000);
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
}

/**
 * Prints the bootstrap start banner.
 */
function printBootstrapHeader(): void {
    Logger.info('');
    Logger.info('------------------------------------');
    Logger.info('         Starting Bootstrap         ');
    Logger.info(`   Time: ${new Date().toISOString()}`);
    Logger.info('------------------------------------');
    Logger.info('');
}

/**
 * Prints a success message after a successful bootstrap.
 *
 * @param elapsedMs Elapsed time in milliseconds
 */
function printBootstrapSuccess(elapsedMs: number): void {
    Logger.info('');
    Logger.info('✔ Bootstrap completed successfully.');
    Logger.info(`Elapsed: ${elapsedMs}ms`);
}

/**
 * Prints detailed error information when the bootstrap fails.
 *
 * @param err Error thrown during bootstrap
 * @param elapsedMs Elapsed time in milliseconds
 */
function printBootstrapFailure(err: unknown, elapsedMs: number): void {
    const msg = err instanceof Error ? err.message : String(err);

    Logger.error('');
    Logger.error('X Bootstrap failed.');
    Logger.error(`Error: ${msg}`);
    Logger.error(`Elapsed: ${elapsedMs}ms`);

    if (err instanceof Error && err.stack) {
        Logger.error(err.stack);
    }
}

/**
 * Prints the bootstrap completion footer.
 */
function printBootstrapFooter(): void {
    Logger.info('');
    Logger.info('--------------------------');
    Logger.info('  Exiting Bootstrap mode  ');
    Logger.info('--------------------------');
    Logger.info('');
}

/**
 * Prints the application startup banner.
 */
function printAppStartBanner(): void {
    Logger.info('');
    Logger.info('--------------------------------------');
    Logger.info('   Starting OEM Service Application');
    Logger.info(`    Time: ${new Date().toISOString()}`);
    Logger.info('--------------------------------------');
    Logger.info('');
}

main().catch(err => {
    Logger.error('Fatal error starting OEM service');
    Logger.error(err);
    process.exit(1);
});
