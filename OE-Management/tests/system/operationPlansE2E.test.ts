import 'reflect-metadata';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import express from 'express';
import bodyParser from 'body-parser';
import axios from 'axios';
import OperationPlansController from '../../src/controllers/operationPlansController';
import OperationPlansService from '../../src/services/operationPlansService';
import { Container } from 'typedi';
import config from '../../src/config';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

jest.setTimeout(90000);

describe('Operation Plans - Full Lifecycle E2E', () => {
    let mongoServer: MongoMemoryServer;
    let app: express.Application;
    let todayStr: string;
    
    const mockRepo = {
        findByDateAndAlgorithm: jest.fn(),
        save: jest.fn(),
        findByDateRange: jest.fn(),
        deleteByDateRange: jest.fn()
    };

    beforeAll(async () => {
        mongoServer = await MongoMemoryServer.create();
        if (mongoose.connection.readyState === 0) {
            await mongoose.connect(mongoServer.getUri());
        }

        Container.reset();
        Container.set(config.repos.operationPlans.name, mockRepo);

        todayStr = new Date().toISOString().split('T')[0];
        
        const service = new OperationPlansService();
        Container.set(config.services.operationPlans.name, service);

        const controller = new OperationPlansController(service as any);
        Container.set(config.controllers.operationPlans.name, controller);

        app = express();
        app.use(bodyParser.json());

        const opPlanController = Container.get(config.controllers.operationPlans.name) as any;

        app.post('/api/operation-plans/generate', (req, res, next) => opPlanController.generatePlans(req, res, next));
        app.post('/api/operation-plans/save', (req, res, next) => opPlanController.savePlans(req, res, next));
        app.post('/api/operation-plans/regenerate', (req, res, next) => opPlanController.regeneratePlans(req, res, next));
        app.get('/api/operation-plans/utilization', (req, res, next) => opPlanController.getResourceUtilization(req, res, next));
    });

    afterAll(async () => {
        await mongoose.disconnect();
        await mongoServer.stop();
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    const setupExternalMocks = () => {
        (mockedAxios as unknown as jest.Mock).mockResolvedValue({
            data: {
                totalDelayMinutes: 5,
                scheduledVessels: 1,
                assignments: [
                    {
                        vesselId: 'Titanic',
                        startHour: 10,
                        endHour: 15,
                        craneId: 'C1',
                        dockId: 'D1',
                        storageId: 'S1',
                        staffIds: ['Ana'],
                        arrivalHour: 9,
                        desiredDepartureHour: 20,
                        delayMinutes: 0
                    }
                ],
                warnings: []
            }
        });

        mockedAxios.get.mockImplementation((url: any) => {
            const u = String(url || '');
            if (u.includes('/Vessels/name/Titanic') || u.includes('/vessels/name/Titanic') || u.includes('/api/Vessel/name/Titanic')) {
                return Promise.resolve({ data: { id: { number: 'IMO-999' } } } as any);
            }
            if (u.includes('/VesselVisits') || u.includes('/VesselVisit') || u.includes('/vessel-visits')) {
                return Promise.resolve({ data: [{ id: 'VVN-MATCH-123', vesselId: 'IMO-999' }] } as any);
            }
            return Promise.reject(new Error('URL Not Mocked: ' + u));
        });
    };

    describe('POST /api/operation-plans/generate', () => {
        it('should return a preview with resolved VVNIDs', async () => {
            setupExternalMocks();
            mockRepo.findByDateAndAlgorithm.mockResolvedValue(null);

            const res = await request(app)
                .post('/api/operation-plans/generate')
                .send({ date: todayStr, algorithm: 'daily' });

            expect(res.status).toBe(200);
            expect(res.body.plans[0].vvnId).toBe('VVN-MATCH-123');
            expect(res.body.id).toBe('Without ID just for preview');
        });
    });

    describe('POST /api/operation-plans/save', () => {
        it('should generate and then persist the plan to the database', async () => {
            setupExternalMocks();
            mockRepo.findByDateAndAlgorithm.mockResolvedValue(null);
            mockRepo.save.mockResolvedValue(undefined);

            const res = await request(app)
                .post('/api/operation-plans/save')
                .set('Authorization', 'unknown@port.com')
                .send({ date: todayStr, algorithm: 'daily' });

            if (res.status !== 201) {
                console.error('Save Test Failed:', res.body);
            }

            expect(res.status).toBe(201);
            expect(mockRepo.save).toHaveBeenCalled();
            expect(res.body.createdBy).toBe('unknown@port.com');
        });

        it('should return 409 Conflict if a plan already exists for that date', async () => {
            mockRepo.findByDateAndAlgorithm.mockResolvedValue({ id: 'EXISTING' });

            const res = await request(app)
                .post('/api/operation-plans/save')
                .send({ date: todayStr, algorithm: 'daily' });

            expect(res.status).toBe(409);
            expect(res.body.error).toBe('Conflict');
        });
    });

    describe('POST /api/operation-plans/regenerate', () => {
        it('should delete existing plans for the day and then persist a new one', async () => {
            setupExternalMocks();
            mockRepo.findByDateAndAlgorithm.mockResolvedValue(null);
            mockRepo.deleteByDateRange.mockResolvedValue(undefined);
            mockRepo.save.mockResolvedValue(undefined);

            const res = await request(app)
                .post('/api/operation-plans/regenerate')
                .set('Authorization', 'user@port.com')
                .send({ date: todayStr, algorithm: 'heuristics' });

            expect(res.status).toBe(200);
            expect(mockRepo.deleteByDateRange).toHaveBeenCalled();
            expect(mockRepo.save).toHaveBeenCalled();
            expect(res.body.operationPlans).toBeTruthy();
        });
    });

    describe('GET /api/operation-plans/utilization', () => {
        it('should calculate resource metrics correctly', async () => {
            const mockData = [
                {
                    operationPlansId: { value: 'OP-1' },
                    targetDay: new Date('2025-12-30'),
                    algorithm: 'daily',
                    plans: [
                        {
                            id: { toString: () => 'PLAN-1' },
                            props: {
                                craneId: 'CRANE-01',
                                startHour: 8,
                                endHour: 12,
                                sequentialId: 1
                            }
                        }
                    ]
                }
            ];

            mockRepo.findByDateRange.mockResolvedValue(mockData);

            const res = await request(app)
                .get('/api/operation-plans/utilization')
                .query({
                    resourceId: 'CRANE-01',
                    type: 'crane',
                    startDate: '2025-12-01',
                    endDate: '2025-12-31'
                });

            expect(res.status).toBe(200);
            expect(res.body.totalAllocatedHours).toBe(4);
            expect(res.body.resourceType).toBe('crane');
        });
    });
});
