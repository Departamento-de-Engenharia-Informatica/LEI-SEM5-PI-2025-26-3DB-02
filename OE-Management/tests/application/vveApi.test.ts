import 'reflect-metadata';
import request from 'supertest';
import { Container } from 'typedi';
import express from 'express';
import bodyParser from 'body-parser';
import { Result } from '../../src/core/logic/Result';
import config from '../../src/config';
import VVEController from '../../src/controllers/VVEController';

describe('VVE API Endpoint (Application)', () => {
    let app: express.Application;

    const mockService = {
        createVVE: jest.fn(),
        recordBerthing: jest.fn(),
        completeVVE: jest.fn(),
        getAllVVEs: jest.fn()
    };

    beforeAll(() => {
        Container.reset();
        Container.set(config.services.vve.name, mockService);

        const controller = new VVEController(mockService as any);
        Container.set(config.controllers.vve.name, controller);

        app = express();
        app.use(bodyParser.json());

        const vveController = Container.get(config.controllers.vve.name) as any;

        app.post('/api/vve', (req, res, next) => vveController.createVVE(req, res, next));
        app.patch('/api/vve/:id/berthing', (req, res, next) => vveController.recordBerthing(req, res, next));
        app.post('/api/vve/:id/complete', (req, res, next) => vveController.completeVVE(req, res, next));
        app.get('/api/vve', (req, res, next) => vveController.getAllVVEs(req, res, next));

        app.use((err, req, res, next) => {
            res.status(500).json({ error: err.message });
        });
    });

    describe('POST /api/vve (Create Execution)', () => {
        it('should return 201 when VVE is created successfully', async () => {
            const mockOutput = { id: 'VVN-01-EXE-01', vvnId: 'VVN-01', status: 'ongoing' };
            mockService.createVVE.mockResolvedValue(Result.ok(mockOutput));

            const response = await request(app)
                .post('/api/vve')
                .set('Authorization', 'manager@port.com')
                .send({ vvnId: 'VVN-01', actualArrivalTime: '2025-12-27T10:00:00Z' });

            expect(response.status).toBe(201);
            expect(response.body.id).toBe('VVN-01-EXE-01');
        });
        
        it('should return 400 if arrival time is missing', async () => {
            const response = await request(app)
                .post('/api/vve')
                .send({ vvnId: 'VVN-01' });

            expect(response.status).toBe(400);
            expect(response.body.error).toContain('required');
        });
    });

    describe('PATCH /api/vve/:id/berthing', () => {
        it('should return 200 when berthing is recorded', async () => {
            const mockOutput = { id: 'EXE-01', actualDockId: 'DOCK-A' };
            mockService.recordBerthing.mockResolvedValue(Result.ok(mockOutput));

            const response = await request(app)
                .patch('/api/vve/EXE-01/berthing')
                .send({ actualBerthTime: '2025-12-27T11:00:00Z', actualDockId: 'DOCK-A' });

            expect(response.status).toBe(200);
            expect(response.body.actualDockId).toBe('DOCK-A');
        });
    });

    describe('POST /api/vve/:id/complete', () => {
        it('should return 400 if service fails to complete (e.g. pending tasks)', async () => {
            mockService.completeVVE.mockResolvedValue(Result.fail('Pending cargo operations'));

            const response = await request(app)
                .post('/api/vve/EXE-01/complete')
                .send({
                    actualUnberthTime: '2025-12-27T15:00:00Z',
                    actualDepartureTime: '2025-12-27T16:00:00Z'
                });

            expect(response.status).toBe(400);
            expect(response.body.error).toBe('Pending cargo operations');
        });
    });

    describe('GET /api/vve', () => {
        it('should return 200 and an alert when no executions exist', async () => {
            mockService.getAllVVEs.mockResolvedValue(Result.fail("No vessel visit executions found."));

            const response = await request(app).get('/api/vve');

            expect(response.status).toBe(200);
            expect(response.body.alert).toBeDefined();
        });
    });
});