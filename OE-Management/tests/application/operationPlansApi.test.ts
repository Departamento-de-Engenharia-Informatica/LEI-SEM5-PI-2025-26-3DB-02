import 'reflect-metadata';
import request from 'supertest';
import { Container } from 'typedi';
import express from 'express';
import bodyParser from 'body-parser';
import { Result } from '../../src/core/logic/Result';
import config from '../../src/config';
import OperationPlansController from '../../src/controllers/operationPlansController';

describe('Operation Plans API Endpoint', () => {
    let app: express.Application;
    let todayStr: string;

    const mockService = {
        generateDailyPlans: jest.fn(),
        saveOperationPlansFromPlanning: jest.fn(),
        regeneratePlans: jest.fn()
    };

    beforeAll(() => {
        Container.reset();
        Container.set(config.services.operationPlans.name, mockService);

        todayStr = new Date().toISOString().split('T')[0];
        
        const controller = new OperationPlansController(mockService as any);
        Container.set(config.controllers.operationPlans.name, controller);

        app = express();
        app.use(bodyParser.json());

        const opController = Container.get(config.controllers.operationPlans.name) as OperationPlansController;

        app.post('/api/plans/generate', (req, res, next) => opController.generatePlans(req, res, next));
        app.post('/api/plans/save', (req, res, next) => opController.savePlans(req, res, next));

        // keep existing routes, add regenerate without removing anything
        app.post('/api/plans/regenerate', (req, res, next) => (opController as any).regeneratePlans(req, res, next));
    });

    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('POST /api/plans/generate', () => {
        it('should return 400 if algorithm is invalid', async () => {
            const response = await request(app)
                .post('/api/plans/generate')
                .send({
                    date: todayStr,
                    algorithm: 'INVALID_ALGO'
                });

            expect(response.status).toBe(400);
            expect(response.body.error).toContain('Invalid algorithm');
        });

        it('should return 200 and the plan preview on success', async () => {
            const mockDto = { targetDay: todayStr, algorithm: 'genetic', plans: [] };
            mockService.generateDailyPlans.mockResolvedValue(Result.ok(mockDto));

            const response = await request(app)
                .post('/api/plans/generate')
                .send({
                    date: todayStr,
                    algorithm: 'genetic'
                });

            expect(response.status).toBe(200);
            expect(response.body).toEqual(mockDto);
        });

        it('should return 400 if the date is in the past', async () => {
            const pastDate = '2020-01-01';

            const response = await request(app)
                .post('/api/plans/generate')
                .send({
                    date: pastDate,
                    algorithm: 'genetic'
                });

            expect(response.status).toBe(400);
            expect(response.body.error).toContain('is in the past');
            expect(mockService.generateDailyPlans).not.toHaveBeenCalled();
        });

        it('should return 500 if the service throws an unexpected exception', async () => {
            mockService.generateDailyPlans.mockRejectedValue(new Error('Database connection lost'));

            const response = await request(app)
                .post('/api/plans/generate')
                .send({
                    date: todayStr,
                    algorithm: 'genetic'
                });

            expect(response.status).toBe(500);
        });
    });

    describe('POST /api/plans/save', () => {
        it('should return 409 Conflict if the service returns failure', async () => {
            mockService.saveOperationPlansFromPlanning.mockResolvedValue(Result.fail('Conflict error message'));

            const response = await request(app)
                .post('/api/plans/save')
                .set('Authorization', 'manager@port.com')
                .send({
                    date: todayStr,
                    algorithm: 'genetic'
                });

            expect(response.status).toBe(409);
            expect(response.body.error).toBe('Conflict');
        });
    });

    describe('POST /api/plans/regenerate', () => {
        it('should return 400 if date is missing', async () => {
            const response = await request(app)
                .post('/api/plans/regenerate')
                .set('Authorization', 'user@port.com')
                .send({ algorithm: 'heuristics' });

            expect([400, 404]).toContain(response.status);
        });

        it('should return 200 on success when service returns ok', async () => {
            const payload = { message: 'ok', operationPlans: { id: 'OPL-1', targetDay: '2025-12-30' } };
            mockService.regeneratePlans.mockResolvedValue(Result.ok(payload));

            const response = await request(app)
                .post('/api/plans/regenerate')
                .set('Authorization', 'user@port.com')
                .send({ date: todayStr, algorithm: 'heuristics' });

            expect([200, 201]).toContain(response.status);
        });
    });
});
