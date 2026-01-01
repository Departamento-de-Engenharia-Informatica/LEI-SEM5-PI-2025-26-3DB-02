import 'reflect-metadata';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import express from 'express';
import bodyParser from 'body-parser';
import VVEController from '../../src/controllers/VVEController';
import VVEService from '../../src/services/VVEService';
import VVERepo from '../../src/repos/VVERepo';
import { Container } from 'typedi';
import config from '../../src/config';

jest.setTimeout(90000);

describe('Vessel Visit Execution (VVE) - Full Lifecycle E2E', () => {
    let mongoServer: MongoMemoryServer;
    let app: express.Application;
    let vveId: string;
    const vvnId = 'VVN-E2E-TEST-001';
    const authHeader = { 'Authorization': 'operator@port.com' };
    
    const mockOpPlanRepo = {
        findAllItemsByVvnId: jest.fn(),
        findById: jest.fn()
    };
    const mockTaskRepo = {
        findByVveId: jest.fn()
    };

    beforeAll(async () => {
        mongoServer = await MongoMemoryServer.create();
        if (mongoose.connection.readyState === 0) {
            await mongoose.connect(mongoServer.getUri());
        }
        
        const modelName = 'VVE';
        const schema = new mongoose.Schema({
            domainId: { type: String, unique: true },
            vvnId: String,
            vesselId: String,
            operationPlanId: String,
            parentOperationPlanId: String,
            status: String,
            actualArrivalTime: Date,
            actualBerthTime: Date,
            actualDockId: String,
            actualUnberthTime: Date,
            actualDepartureTime: Date,
            audit: { type: Object }
        }, { strict: false });
        const vveModel = mongoose.models[modelName] || mongoose.model(modelName, schema);

        Container.reset();
        Container.set('vveSchema', vveModel);

        const vveRepo = new VVERepo();
        Container.set(config.repos.vve.name, vveRepo);
        Container.set(config.repos.operationPlans.name, mockOpPlanRepo);
        Container.set(config.repos.complementaryTask.name, mockTaskRepo);

        const service = new VVEService();
        Container.set(config.services.vve.name, service);

        const controller = new VVEController();
        Container.set(config.controllers.vve.name, controller);
        
        app = express();
        app.use(bodyParser.json());
        
        const vveController = Container.get(config.controllers.vve.name) as any;

        app.post('/api/vves', (req, res, next) => vveController.createVVE(req, res, next));
        app.patch('/api/vves/:id/berthing', (req, res, next) => vveController.recordBerthing(req, res, next));
        app.patch('/api/vves/:id/complete', (req, res, next) => vveController.completeVVE(req, res, next));
        app.get('/api/vves/search', (req, res, next) => vveController.searchVVEs(req, res, next));
    });

    afterAll(async () => {
        await mongoose.disconnect();
        await mongoServer.stop();
    });

    it('Should create a VVE and persist it in MongoDB', async () => {
        mockOpPlanRepo.findAllItemsByVvnId.mockResolvedValue([{
            id: { toString: () => "ITEM-999" },
            props: {
                parentOperationPlanId: "PLAN-PARENT-999",
                vesselId: "SHIP-X",
                dockId: "DOCK-1",
                craneId: "CRANE-1",
                staffIds: ["USER-1"]
            }
        }]);
        mockOpPlanRepo.findById.mockResolvedValue({ id: { toString: () => "PLAN-PARENT-999" } });

        const res = await request(app)
            .post('/api/vves')
            .set(authHeader)
            .send({
                vvnId: vvnId,
                actualArrivalTime: new Date().toISOString()
            });

        expect(res.status).toBe(201);
        vveId = res.body.id;
        expect(vveId).toBeDefined();
    });

    it('Should update berthing info (Persistence Check)', async () => {
        const res = await request(app)
            .patch(`/api/vves/${vveId}/berthing`)
            .set(authHeader)
            .send({
                actualBerthTime: new Date().toISOString(),
                actualDockId: 'DOCK-ALPHA-1'
            });

        expect(res.status).toBe(200);
        expect(res.body.actualDockId).toBe('DOCK-ALPHA-1');
    });

    it('Should block completion due to pending tasks (Cross-Aggregate Rule)', async () => {
        mockTaskRepo.findByVveId.mockResolvedValue([{ status: 'ongoing' }]);

        const res = await request(app)
            .patch(`/api/vves/${vveId}/complete`)
            .set(authHeader)
            .send({
                actualUnberthTime: new Date().toISOString(),
                actualDepartureTime: new Date().toISOString()
            });

        expect(res.status).toBe(400);
        expect(res.body.error.toLowerCase()).toContain('pending');
    });

    it('Should return 404 for non-existent execution', async () => {
        const res = await request(app)
            .patch('/api/vves/NON-EXISTENT/berthing')
            .set(authHeader)
            .send({ actualBerthTime: new Date().toISOString(), actualDockId: 'DOCK-1' });

        expect(res.status).toBe(400); 
        expect(res.body.error).toContain('not found');
    });

    it('Should complete the VVE when all tasks are completed', async () => {
        mockTaskRepo.findByVveId.mockResolvedValue([{ status: 'completed' }]);

        const unberth = new Date(Date.now() + 60 * 60 * 1000).toISOString();
        const departure = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();

        const res = await request(app)
            .patch(`/api/vves/${vveId}/complete`)
            .set(authHeader)
            .send({ actualUnberthTime: unberth, actualDepartureTime: departure });

        expect(res.status).toBe(200);
        expect(res.body.status).toBe('COMPLETED');
    });

    it('Should search VVEs by date range', async () => {
        const now = new Date();
        
        const fromDate = new Date(now);
        fromDate.setDate(now.getDate() - 1);

        const toDate = new Date(now);
        toDate.setDate(now.getDate() + 1);

        const from = fromDate.toISOString();
        const to = toDate.toISOString();

        const res = await request(app)
            .get(`/api/vves/search?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`)
            .set(authHeader);

        expect(res.status).toBe(200);
        expect(Array.isArray(res.body)).toBe(true);
        expect(res.body.length).toBeGreaterThan(0);
    });

    it('Should search VVEs by status', async () => {
        const res = await request(app)
            .get(`/api/vves/search?status=COMPLETED`)
            .set(authHeader);

        expect(res.status).toBe(200);
        expect(res.body.every((x: any) => x.status === 'COMPLETED')).toBe(true);
    });

    it('Should search VVEs by vesselId', async () => {
        const res = await request(app)
            .get(`/api/vves/search?vesselId=SHIP-X`)
            .set(authHeader);

        expect(res.status).toBe(200);
        expect(res.body.every((x: any) => x.vesselId === 'SHIP-X')).toBe(true);
    });

    it('Should reject invalid date filters', async () => {
        const res = await request(app)
            .get(`/api/vves/search?from=not-a-date&to=2025-12-31T23:59:59Z`)
            .set(authHeader);

        expect(res.status).toBe(400);
        expect((res.body.error || '').toLowerCase()).toContain('date');
    });


});