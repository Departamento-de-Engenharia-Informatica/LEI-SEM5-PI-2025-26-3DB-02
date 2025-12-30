import 'reflect-metadata';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import express from 'express';
import bodyParser from 'body-parser';
import ComplementaryTaskController from '../../src/controllers/complementaryTaskController';
import ComplementaryTaskService from '../../src/services/complementaryTaskService';
import { Container } from 'typedi';
import config from '../../src/config';

jest.setTimeout(90000);

describe('Complementary Task - Full Lifecycle E2E', () => {
    let mongoServer: MongoMemoryServer;
    let app: express.Application;

    const mockTaskRepo = {
        save: jest.fn(),
        findById: jest.fn(),
        findAllWithFilters: jest.fn(),
        findOverlappingForTeam: jest.fn(),
        findByVveId: jest.fn()
    };

    const mockCategoryRepo = {
        findByCode: jest.fn()
    };

    const mockVveRepo = {
        findByDomainId: jest.fn(),
        findAll: jest.fn()
    };

    beforeAll(async () => {
        mongoServer = await MongoMemoryServer.create();
        if (mongoose.connection.readyState === 0) {
            await mongoose.connect(mongoServer.getUri());
        }
        Container.reset();

        Container.set(config.repos.complementaryTask.name, mockTaskRepo);
        Container.set(config.repos.complementaryTaskCategory.name, mockCategoryRepo);
        Container.set(config.repos.vve.name, mockVveRepo);

        const service = new ComplementaryTaskService();
        Container.set(config.services.complementaryTask.name, service);
        
        const controller = new ComplementaryTaskController();
        Container.set(config.controllers.complementaryTask.name, controller);

        app = express();
        app.use(bodyParser.json());

        const taskController = Container.get(config.controllers.complementaryTask.name) as any;

        app.post('/api/complementary-tasks', (req, res, next) => taskController.createTask(req, res, next));
        app.get('/api/complementary-tasks', (req, res, next) => taskController.listTasks(req, res, next));
        app.patch('/api/complementary-tasks', (req, res, next) => taskController.updateTask(req, res, next));
    });

    afterAll(async () => {
        await mongoose.disconnect();
        await mongoServer.stop();
    });

    afterEach(() => {
        jest.clearAllMocks();
    });
    
    const createMockTask = (id: string, vveId: string) => ({
        id: { toString: () => id },
        vveId: vveId,
        responsibleTeam: 'Team-Alpha',
        startTime: new Date(),
        endTime: new Date(),
        status: 'ongoing',
        impactsOperations: true,
        props: {
            category: { code: 'CAT01', name: 'Maintenance', duration: 60 },
            responsibleTeam: 'Team-Alpha',
            startTime: new Date(),
            endTime: new Date(),
            status: 'ongoing',
            impactsOperations: true,
            vveId: vveId
        },
        update: jest.fn().mockReturnValue({ isFailure: false })
    });

    describe('POST /api/complementary-tasks', () => {
        it('Should create a task successfully with valid data', async () => {
            const futureDate = new Date();
            futureDate.setHours(futureDate.getHours() + 2);

            mockVveRepo.findByDomainId.mockResolvedValue({ domainId: 'VVE-01', status: 'IN_PROGRESS' });
            mockCategoryRepo.findByCode.mockResolvedValue({ code: 'CAT01', duration: 60 });
            mockTaskRepo.findOverlappingForTeam.mockResolvedValue(null);
            
            const mockTask = createMockTask('TASK-123', 'VVE-01');
            mockTaskRepo.save.mockResolvedValue(mockTask);

            const res = await request(app)
                .post('/api/complementary-tasks')
                .send({
                    category: { code: 'CAT01' },
                    responsibleTeam: 'Team-Alpha',
                    startTime: futureDate.toISOString(),
                    status: 'ongoing',
                    vveId: 'VVE-01'
                });

            expect(res.status).toBe(201);
            expect(res.body.vveId).toBe('VVE-01');
        });
    });

    describe('GET /api/complementary-tasks', () => {
        it('Should list tasks and enrich with Vessel Name', async () => {
            const mockTask = createMockTask('TASK-1', 'VVE-100');

            mockTaskRepo.findAllWithFilters.mockResolvedValue([mockTask]);
            mockVveRepo.findAll.mockResolvedValue([
                { id: { toString: () => 'VVE-100' }, props: { vesselId: 'Titanic' } }
            ]);

            const res = await request(app).get('/api/complementary-tasks');

            expect(res.status).toBe(200);
            expect(Array.isArray(res.body)).toBe(true);
            expect(res.body[0].vesselName).toBe('Titanic');
        });
    });

    describe('PATCH /api/complementary-tasks', () => {
        it('Should update task status successfully', async () => {
            const existingTask = createMockTask('TASK-1', 'VVE-100');
            mockTaskRepo.findById.mockResolvedValue(existingTask);
            mockTaskRepo.findOverlappingForTeam.mockResolvedValue(null);
            mockCategoryRepo.findByCode.mockResolvedValue({ code: 'CAT01', duration: 60 });

            const res = await request(app)
                .patch('/api/complementary-tasks')
                .send({
                    id: 'TASK-1',
                    status: 'completed',
                    impactsOperations: false
                });

            expect(res.status).toBe(200);
            expect(mockTaskRepo.save).toHaveBeenCalled();
        });

        it('Should return 404 if the task does not exist', async () => {
            mockTaskRepo.findById.mockResolvedValue(null);

            const res = await request(app)
                .patch('/api/complementary-tasks')
                .send({ id: 'NON-EXISTENT', status: 'completed' });

            expect(res.status).toBe(404);
            expect(res.body.error).toContain('not found');
        });
    });
});