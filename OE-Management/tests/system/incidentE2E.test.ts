import 'reflect-metadata';
import request from 'supertest';
import express from 'express';
import { Container } from 'typedi';

import config from '../../src/config';
import incidentsRoute from '../../src/api/routes/incidentsRoute';

describe('Incidents E2E flow', () => {
    const ctrl = {
        createIncident: jest.fn(),
        listIncidents: jest.fn(),
        getIncidentById: jest.fn(),
        updateIncident: jest.fn(),
        resolveIncident: jest.fn(),
        attachVVE: jest.fn(),
        detachVVE: jest.fn(),
        deleteIncident: jest.fn()
    };

    const buildApp = () => {
        const app = express();
        app.use(express.json());

        Container.set(config.controllers.incidents.name, ctrl as any);
        incidentsRoute(app as any);

        return app;
    };

    beforeEach(() => {
        jest.clearAllMocks();
    });

    afterEach(() => {
        Container.reset();
    });

    it('create, get, resolve should behave as expected', async () => {
        const app = buildApp();

        ctrl.createIncident.mockImplementation((req: any, res: any) =>
            res.status(201).json({ id: req.body.id, status: 'ACTIVE' })
        );

        ctrl.getIncidentById.mockImplementation((req: any, res: any) =>
            res.status(200).json({ id: req.params.id, status: 'ACTIVE' })
        );

        ctrl.resolveIncident.mockImplementation((req: any, res: any) =>
            res.status(200).json({ id: req.params.id, status: 'RESOLVED' })
        );

        const createBody = {
            id: 'INC-777',
            incidentTypeId: 'T-INC0001',
            startTime: '2025-12-25T08:30:00.000Z',
            description: 'Test incident',
            createdBy: 'user@email.com',
            scope: 'ALL_ONGOING',
            status: 'ACTIVE',
            affectedVveIds: [],
            upcomingFrom: null,
            upcomingTo: null,
            endTime: null
        };

        const created = await request(app).post('/incidents').send(createBody);
        expect(created.status).toBe(201);
        expect(created.body.id).toBe('INC-777');

        const fetched = await request(app).get('/incidents/INC-777');
        expect(fetched.status).toBe(200);
        expect(fetched.body.id).toBe('INC-777');

        const resolved = await request(app)
            .patch('/incidents/INC-777/resolve')
            .send({ endTime: '2025-12-26T10:00:00.000Z' });

        expect(resolved.status).toBe(200);
        expect(resolved.body.status).toBe('RESOLVED');
    });
});
