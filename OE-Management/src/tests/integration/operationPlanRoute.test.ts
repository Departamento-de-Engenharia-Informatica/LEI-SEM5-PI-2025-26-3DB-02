import express, { Router } from 'express';
import request from 'supertest';
import { Container } from 'typedi';

import operationPlansRoute from '../../api/routes/operationPlansRoute';
import config from '../../config';
import OperationPlansController from '../../controllers/operationPlansController';

/**
 * Integration tests for the Operation Plans routes.
 *
 * Goal:
 * - Validate HTTP status codes and payload shapes
 * - Validate request validation rules (auth, algorithm, date constraints)
 * - Validate that the controller delegates to the service with the correct calls
 *
 * Note:
 * - This is not a full e2e test. We mock the service to isolate route/controller behavior.
 */
describe('Operation Plans Routes integration', () => {
    /**
     * Mocked service injected into the controller.
     * Each test can configure resolved values per method.
     */
    const serviceMock: any = {
        generateDailyPlans: jest.fn(),
        saveOperationPlansFromPlanning: jest.fn(),
        getResourceUtilization: jest.fn()
    };

    /**
     * Factory that builds a small express app with the real routes.
     * This mimics your real runtime wiring:
     * - Route registration
     * - Controller resolved from typedi container
     */
    const makeApp = () => {
        const app = express();
        app.use(express.json());

        const root = Router();
        app.use('/api/oem', root);

        // Register controller instance in DI container, like in your real project
        const ctrl = new OperationPlansController(serviceMock);
        Container.set(config.controllers.operationPlans.name, ctrl);

        // Register routes
        operationPlansRoute(root);

        return app;
    };

    beforeEach(() => {
        jest.clearAllMocks();
        Container.reset();
    });

    it('POST /operation-plans/preview returns 401 without authorization', async () => {
        const app = makeApp();

        const res = await request(app)
            .post('/api/oem/operation-plans/preview')
            .send({ date: '2025-12-26', algorithm: 'daily' });

        expect(res.status).toBe(401);
        expect(res.body).toHaveProperty('title', 'Unauthorized');
    });

    it('POST /operation-plans/preview returns 400 on invalid algorithm', async () => {
        const app = makeApp();

        const res = await request(app)
            .post('/api/oem/operation-plans/preview')
            .set('authorization', 'user@email.com')
            .send({ date: '2025-12-26', algorithm: 'invalid' });

        expect(res.status).toBe(400);
        expect(res.body.error).toContain('Invalid algorithm');
    });

    it('POST /operation-plans/preview returns 400 on past date', async () => {
        const app = makeApp();

        const res = await request(app)
            .post('/api/oem/operation-plans/preview')
            .set('authorization', 'user@email.com')
            .send({ date: '2000-01-01', algorithm: 'daily' });

        expect(res.status).toBe(400);
        expect(res.body.error).toContain('in the past');
    });

    it('POST /operation-plans/preview returns 200 and payload on success', async () => {
        const app = makeApp();

        // Arrange: the controller expects a Result-like object from the service
        serviceMock.generateDailyPlans.mockResolvedValueOnce({
            isFailure: false,
            isSuccess: true,
            getValue: () => ({
                id: 'Without ID just for preview',
                targetDay: '2025-12-26',
                totalDelayMinutes: 0,
                scheduledVessels: 1,
                algorithm: 'daily',
                createdBy: 'user@email.com',
                createdAt: new Date().toISOString(),
                plans: [{ id: 'Item without ID for preview' }],
                vvnIds: [],
                warnings: []
            })
        });

        const res = await request(app)
            .post('/api/oem/operation-plans/preview')
            .set('authorization', 'user@email.com')
            .send({ date: '2025-12-26', algorithm: 'daily' });

        expect(res.status).toBe(200);
        expect(res.body).toHaveProperty('targetDay', '2025-12-26');

        // Assert: route/controller must delegate to service once
        expect(serviceMock.generateDailyPlans).toHaveBeenCalledTimes(1);
    });

    it('POST /operation-plans/save returns 201 on success', async () => {
        const app = makeApp();

        serviceMock.saveOperationPlansFromPlanning.mockResolvedValueOnce({
            isFailure: false,
            isSuccess: true,
            getValue: () => ({
                id: 'OPL-123',
                targetDay: '2025-12-26',
                algorithm: 'daily',
                createdBy: 'user@email.com'
            })
        });

        const res = await request(app)
            .post('/api/oem/operation-plans/save')
            .set('authorization', 'user@email.com')
            .send({ date: '2025-12-26', algorithm: 'daily' });

        expect(res.status).toBe(201);
        expect(res.body).toHaveProperty('id', 'OPL-123');

        expect(serviceMock.saveOperationPlansFromPlanning).toHaveBeenCalledTimes(1);
    });

    it('POST /operation-plans/save returns 409 when MongoDB duplicate key error is raised (code 11000)', async () => {
        const app = makeApp();

        /**
         * In the real app, this usually happens when Mongo rejects an insert
         * due to a unique index (same date + algorithm).
         *
         * The controller only returns 409 when it catches an exception with code 11000.
         */
        serviceMock.saveOperationPlansFromPlanning.mockRejectedValueOnce({ code: 11000 });

        const res = await request(app)
            .post('/api/oem/operation-plans/save')
            .set('authorization', 'user@email.com')
            .send({ date: '2025-12-26', algorithm: 'daily' });

        expect(res.status).toBe(409);
        expect(res.body).toHaveProperty('error', 'Conflict');
        expect(res.body).toHaveProperty('message');
        expect(String(res.body.message)).toContain('already exists');

        expect(serviceMock.saveOperationPlansFromPlanning).toHaveBeenCalledTimes(1);
    });
});


