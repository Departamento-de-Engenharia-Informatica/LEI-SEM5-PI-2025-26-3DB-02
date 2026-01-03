import 'reflect-metadata';
import request from 'supertest';
import express from 'express';
import { Container } from 'typedi';

import config from '../../src/config';
import incidentTypesRoute from '../../src/api/routes/incidentTypesRoute';

describe('Incident Types E2E flow', () => {
    const ctrl = {
        createIncidentType: jest.fn(),
        listAll: jest.fn(),
        getByCode: jest.fn(),
        updateIncidentType: jest.fn(),
        deleteIncidentType: jest.fn()
    };

    const buildApp = () => {
        const app = express();
        app.use(express.json());

        Container.set(config.controllers.incidentTypes.name, ctrl as any);
        incidentTypesRoute(app as any);

        return app;
    };

    beforeEach(() => {
        jest.clearAllMocks();
    });

    afterEach(() => {
        Container.reset();
    });

    it('should create a new incident type', async () => {
        const app = buildApp();

        ctrl.createIncidentType.mockImplementation((req: any, res: any) =>
            res.status(201).json({ code: req.body.code, name: req.body.name })
        );

        const response = await request(app).post('/incident-types').send({
            code: 'T-INC0009',
            name: 'Security Alert',
            description: 'Gate incident',
            severity: 'MAJOR',
            parentTypeCode: null
        });

        expect(response.status).toBe(201);
        expect(response.body.code).toBe('T-INC0009');
        expect(response.body.name).toBe('Security Alert');
    });

    it('should fetch an incident type by code', async () => {
        const app = buildApp();

        ctrl.getByCode.mockImplementation((req: any, res: any) =>
            res.status(200).json({ code: req.params.code, name: 'Safety Incident' })
        );

        const response = await request(app).get('/incident-types/T-INC0010');

        expect(response.status).toBe(200);
        expect(response.body.code).toBe('T-INC0010');
        expect(response.body.name).toBe('Safety Incident');
    });

    it('should update an incident type', async () => {
        const app = buildApp();

        ctrl.updateIncidentType.mockImplementation((req: any, res: any) =>
            res.status(200).json({ code: req.params.code, updated: true })
        );

        const response = await request(app)
            .put('/incident-types/T-INC0009')
            .send({ name: 'Updated', description: 'Updated', severity: 'MINOR' });

        expect(response.status).toBe(200);
        expect(response.body.updated).toBe(true);
        expect(response.body.code).toBe('T-INC0009');
    });
});
