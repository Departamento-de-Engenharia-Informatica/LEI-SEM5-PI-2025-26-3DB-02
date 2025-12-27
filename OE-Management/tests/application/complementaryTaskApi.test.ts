import 'reflect-metadata';
import request from 'supertest';
import { Container } from 'typedi';
import express from 'express';
import bodyParser from 'body-parser';
import { Result } from '../../src/core/logic/Result';
import config from '../../src/config';
import ComplementaryTaskController from '../../src/controllers/complementaryTaskController';

describe('Complementary Task API Endpoint', () => {
    let app: express.Application;

    const mockService = {
        recordTask: jest.fn(),
        listTasks: jest.fn(),
        updateTask: jest.fn()
    };

    beforeAll(() => {
        Container.reset();
        Container.set(config.services.complementaryTask.name, mockService);

        const controller = new ComplementaryTaskController(mockService as any);
        Container.set(config.controllers.complementaryTask.name, controller);

        app = express();
        app.use(bodyParser.json());

        const taskController = Container.get(config.controllers.complementaryTask.name) as any;

        app.post('/api/tasks', (req, res, next) => taskController.createTask(req, res, next));
        app.get('/api/tasks', (req, res, next) => taskController.listTasks(req, res, next));
        app.patch('/api/tasks', (req, res, next) => taskController.updateTask(req, res, next));

        app.use((err, req, res, next) => {
            res.status(500).json({ error: err.message });
        });
    });

    describe('POST /api/tasks (Record Task)', () => {
        it('should return 400 if required fields are missing', async () => {
            mockService.recordTask.mockResolvedValue(Result.fail('vveId and actualArrivalTime are required.'));

            const response = await request(app)
                .post('/api/tasks')
                .send({ vveId: 'VVE-123' });

            expect(response.status).toBe(400);
            expect(response.body.error).toBeDefined();
        });
        
        it('should return 201 when task is recorded successfully', async () => {
            const mockDto = { id: 'TASK-01', vveId: 'VVE-123', status: 'ongoing' };
            mockService.recordTask.mockResolvedValue(Result.ok(mockDto));

            const response = await request(app)
                .post('/api/tasks')
                .send({
                    vveId: 'VVE-123',
                    startTime: '2026-01-01T10:00:00Z',
                    category: { code: 'CLEAN' },
                    status: 'ongoing',
                    responsibleTeam: 'Team A'
                });

            expect(response.status).toBe(201);
            expect(response.body.id).toBe('TASK-01');
        });
    });

    describe('GET /api/tasks (Listing)', () => {
        it('should return 200 and a message when no tasks are found', async () => {
            mockService.listTasks.mockResolvedValue(Result.ok([]));

            const response = await request(app).get('/api/tasks');

            expect(response.status).toBe(200);
            expect(response.body.message).toContain('No complementary tasks have been found');
        });
    });

    describe('PATCH /api/tasks (Update)', () => {
        it('should return 404 if the task to update is not found', async () => {
            mockService.updateTask.mockResolvedValue(Result.fail('Task not found'));

            const response = await request(app)
                .patch('/api/tasks')
                .send({ id: 'NON-EXISTENT', status: 'completed' });

            expect(response.status).toBe(404);
            expect(response.body.error).toBe('Task not found');
        });
        
        it('should return 500 on unexpected service crash', async () => {
            mockService.updateTask.mockRejectedValue(new Error('Internal Database Crash'));

            const response = await request(app)
                .patch('/api/tasks')
                .send({ id: 'TASK-01', status: 'completed' });

            expect(response.status).toBe(500);
            expect(response.body.error).toBe('Internal Database Crash');
        });
    });
});