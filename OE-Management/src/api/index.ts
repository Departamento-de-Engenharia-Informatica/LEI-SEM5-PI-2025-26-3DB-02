/**
 * API Entry Point.
 * Centralizes and registers all functional routes for the OEM service.
 */

import { Router } from 'express';
import healthRoute from './routes/healthRoute';
import operationPlansRoute from './routes/operationPlansRoute';
import complementaryTaskRoute from './routes/complementaryTaskRoute';
import complementaryTaskCategoryRoute from './routes/complementaryTaskCategoryRoute';
import vveRoute from './routes/vveRoute';
import incidentTypesRoute from './routes/incidentTypesRoute';
import incidentsRoute from './routes/incidentsRoute';

/**
 * Initializes and returns the master Express Router.
 * This router aggregates the health, planning, task, and execution modules.
 * * @returns {Router} The configured master router instance.
 */
export default () => {
    const app = Router();

    // System health monitoring and heartbeat
    healthRoute(app);

    // Resource planning and daily operation schedules
    operationPlansRoute(app);

    // Auxiliary tasks and maintenance activities
    complementaryTaskRoute(app);

    // Category complementary tasks and maintenance activities
    complementaryTaskCategoryRoute(app);

    // Real-time vessel visit execution tracking
    vveRoute(app);

    // Classification and types of incidents (Safety, Equipment, etc.)
    incidentTypesRoute(app);

    // Operational incident records and resolution tracking
    incidentsRoute(app);

    return app;
}