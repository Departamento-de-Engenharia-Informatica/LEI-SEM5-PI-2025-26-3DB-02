import 'reflect-metadata';
import request from 'supertest';
import { Container } from 'typedi';
import express from 'express';
import bodyParser from 'body-parser';
import { Result } from '../../src/core/logic/Result';
import config from '../../src/config';
import ComplementaryTaskCategoryController from '../../src/controllers/complementaryTaskCategoryController';

describe('Complementary Task Category API Endpoint', () => {
    let app: express.Application;

    const mockService = {
        createCategory: jest.fn(),
        listAll: jest.fn()
    };

    beforeAll(() => {
        Container.reset();
        Container.set(config.services.complementaryTaskCategory.name, mockService);
        const controller = new ComplementaryTaskCategoryController();
        Container.set(config.controllers.complementaryTaskCategory.name, controller);

        app = express();
        app.use(bodyParser.json());

        const categoryController = Container.get(config.controllers.complementaryTaskCategory.name) as any;
        
        app.post('/api/tasks/categories', (req, res, next) => categoryController.createCategory(req, res, next));
        app.get('/api/tasks/categories', (req, res, next) => categoryController.listAll(req, res, next));
        app.use((err, req, res, next) => {
            res.status(500).json({ error: err.message });
        });
    });

    describe('POST /api/tasks/categories', () => {
        it('should return 201 when category is created successfully', async () => {
            const mockDto = { code: 'CLEAN', name: 'Cleaning', duration: 60 };
            mockService.createCategory.mockResolvedValue(Result.ok(mockDto));

            const response = await request(app)
                .post('/api/tasks/categories')
                .send(mockDto);
            
            expect(response.status).toBe(201);
            expect(response.body.code).toBe('CLEAN');
        });

        it('should return 400 if validation fails (e.g., negative duration)', async () => {
            const errorMsg = 'Duration must be a positive number.';
            mockService.createCategory.mockResolvedValue(Result.fail(errorMsg));

            const response = await request(app)
                .post('/api/tasks/categories')
                .send({ code: 'INVALID', duration: -10 });

            expect(response.status).toBe(400);
            expect(response.body.error).toBe(errorMsg);
        });
        
        it('should return 400 if category code already exists', async () => {
            mockService.createCategory.mockResolvedValue(Result.fail('Category code already exists'));

            const response = await request(app)
                .post('/api/tasks/categories')
                .send({ code: 'DUPLICATE', name: 'Test', duration: 30 });
            
            expect(response.status).toBe(400);
            expect(response.body.error).toBe('Category code already exists');
        });
    });

    describe('GET /api/tasks/categories', () => {
        it('should return 200 and a list of categories', async () => {
            const mockList = [{ code: 'CAT1', name: 'Category 1' }, { code: 'CAT2', name: 'Category 2' }];
            mockService.listAll.mockResolvedValue(Result.ok(mockList));

            const response = await request(app).get('/api/tasks/categories');

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBe(2);
        });

        it('should return 200 and an alert message when no categories exist', async () => {
            mockService.listAll.mockResolvedValue(Result.ok([]));

            const response = await request(app).get('/api/tasks/categories');

            expect(response.status).toBe(200);
            expect(response.body.alert).toBe('No complementary task categories found.');
        });
    });
});