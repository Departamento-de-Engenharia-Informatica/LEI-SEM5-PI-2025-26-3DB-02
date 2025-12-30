import 'reflect-metadata';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import express from 'express';
import bodyParser from 'body-parser';
import ComplementaryTaskCategoryController from '../../src/controllers/complementaryTaskCategoryController';
import ComplementaryTaskCategoryService from '../../src/services/complementaryTaskCategoryService';
import ComplementaryTaskCategoryRepo from '../../src/repos/complementaryTaskCategoryRepo';
import { Container } from 'typedi';
import config from '../../src/config';

jest.setTimeout(90000);

describe('Complementary Task Category - Full Lifecycle E2E', () => {
    let mongoServer: MongoMemoryServer;
    let app: express.Application;

    beforeAll(async () => {
        mongoServer = await MongoMemoryServer.create();
        const uri = mongoServer.getUri();
        if (mongoose.connection.readyState === 0) {
            await mongoose.connect(uri);
        }

        let model;
        const modelName = 'ComplementaryTaskCategory';
        if (mongoose.models[modelName]) {
            model = mongoose.model(modelName);
        } else {
            model = mongoose.model(modelName, new mongoose.Schema({
                domainId: { type: String, unique: true },
                code: { type: String, unique: true },
                name: String,
                description: String,
                duration: Number
            }));
        }
        
        Container.reset();
        Container.set('complementaryTaskCategorySchema', model);

        const repo = new ComplementaryTaskCategoryRepo();
        Container.set(config.repos.complementaryTaskCategory.name, repo);

        const service = new ComplementaryTaskCategoryService();
        Container.set(config.services.complementaryTaskCategory.name, service);

        const controller = new ComplementaryTaskCategoryController();
        Container.set(config.controllers.complementaryTaskCategory.name, controller);

        app = express();
        app.use(bodyParser.json());

        const categoryController = Container.get(config.controllers.complementaryTaskCategory.name) as any;
        
        app.post('/api/categories', (req, res, next) => controller.createCategory(req, res, next));
        app.get('/api/categories', (req, res, next) => controller.listAll(req, res, next));
    });

    afterAll(async () => {
        await mongoose.disconnect();
        await mongoServer.stop();
    });

    it('should persist a category and retrieve it from the real in-memory DB', async () => {
        const payload = {
            code: 'E2E-SUCCESS-100',
            name: 'Final Test',
            description: 'Testing persistence',
            duration: 45
        };

        const resCreate = await request(app)
            .post('/api/categories')
            .send(payload);

        expect([200, 201]).toContain(resCreate.status);
        expect(resCreate.body.code).toBe('E2E-SUCCESS-100');

        const resList = await request(app).get('/api/categories');

        expect(resList.status).toBe(200);
        expect(Array.isArray(resList.body)).toBe(true);

        const found = resList.body.find((c: any) => c.code === 'E2E-SUCCESS-100');
        expect(found).toBeDefined();
        expect(found.name).toBe('Final Test');
    });

    it('should fail to create a category with a duplicate code (Uniqueness Rule)', async () => {
        const payload = { code: 'DUP-01', name: 'First', duration: 30 };
        await request(app).post('/api/categories').send(payload);

        const res = await request(app)
            .post('/api/categories')
            .send({ code: 'DUP-01', name: 'Second', duration: 60 });

        expect(res.status).toBe(400);
        expect(res.body.error).toContain('already exists');
    });

    it('should fail if duration is invalid (Domain Invariant)', async () => {
        const payload = { code: 'INVALID-DUR', name: 'Negative', duration: -10 };

        const res = await request(app)
            .post('/api/categories')
            .send(payload);
        
        expect(res.status).toBe(400);
        expect(res.body.error).toContain('positive number');
    });

    it('should return 200 and empty alert if no categories exist (Empty State)', async () => {
        await mongoose.connection.db.dropCollection('complementarytaskcategories');

        const res = await request(app).get('/api/categories');

        expect(res.status).toBe(200);
        expect(res.body.alert).toBe('No complementary task categories found.');
    });
});