// tests/application/IncidentTypeApi.test.ts
import 'reflect-metadata';
import request from 'supertest';
import express from 'express';
import { Container } from 'typedi';

import config from '../../src/config';
import incidentTypesRoute from '../../src/api/routes/incidentTypesRoute';

describe('Incident Types API route', () => {
    const ctrl = {
        createIncidentType: jest.fn(),
        listAll: jest.fn(),
        getByCode: jest.fn(),
        updateIncidentType: jest.fn(),
        deleteIncidentType: jest.fn(),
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

    it('POST /incident-types should call controller.createIncidentType', async () => {
        const app = buildApp();

        ctrl.createIncidentType.mockImplementation((req: any, res: any) =>
            res.status(201).json({ id: req.body.code, name: req.body.name })
        );

        const body = {
            code: 'T-INC0001',
            name: 'Crane Malfunction',
            description: 'Crane failure',
            severity: 'MAJOR',
            parentTypeCode: null,
        };

        const res = await request(app).post('/incident-types').send(body);

        expect(res.status).toBe(201);
        expect(ctrl.createIncidentType).toHaveBeenCalledTimes(1);
    });

    it('GET /incident-types should call controller.listAll', async () => {
        const app = buildApp();

        ctrl.listAll.mockImplementation((req: any, res: any) =>
            res.status(200).json([])
        );

        const res = await request(app).get('/incident-types');

        expect(res.status).toBe(200);
        expect(ctrl.listAll).toHaveBeenCalledTimes(1);
    });

    it('GET /incident-types/:code should call controller.getByCode', async () => {
        const app = buildApp();

        ctrl.getByCode.mockImplementation((req: any, res: any) =>
            res.status(200).json({ id: req.params.code, name: 'Safety Incident' })
        );

        const res = await request(app).get('/incident-types/T-INC0001');

        expect(res.status).toBe(200);
        expect(ctrl.getByCode).toHaveBeenCalledTimes(1);
    });

    it('PUT /incident-types/:code should call controller.updateIncidentType', async () => {
        const app = buildApp();

        ctrl.updateIncidentType.mockImplementation((req: any, res: any) =>
            res.status(200).json({ id: req.params.code, updated: true })
        );

        const body = {
            name: 'Updated name',
            description: 'Updated description',
            severity: 'MINOR',
        };

        const res = await request(app).put('/incident-types/T-INC0001').send(body);

        expect(res.status).toBe(200);
        expect(ctrl.updateIncidentType).toHaveBeenCalledTimes(1);
    });

    it('DELETE /incident-types/:code should call controller.deleteIncidentType', async () => {
        const app = buildApp();

        ctrl.deleteIncidentType.mockImplementation((req: any, res: any) =>
            res.status(200).json({ deleted: true })
        );

        const res = await request(app).delete('/incident-types/T-INC0001');

        expect(res.status).toBe(200);
        expect(ctrl.deleteIncidentType).toHaveBeenCalledTimes(1);
    });
});
