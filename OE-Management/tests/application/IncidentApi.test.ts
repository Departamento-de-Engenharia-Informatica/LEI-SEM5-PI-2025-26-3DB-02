// tests/application/IncidentApi.test.ts
import 'reflect-metadata';
import request from 'supertest';
import express from 'express';
import { Container } from 'typedi';

import config from '../../src/config';
import incidentsRoute from '../../src/api/routes/incidentsRoute';

describe('Incidents API route', () => {
    const ctrl = {
        createIncident: jest.fn(),
        listIncidents: jest.fn(),
        getIncidentById: jest.fn(),
        updateIncident: jest.fn(),
        resolveIncident: jest.fn(),
        attachVve: jest.fn(),
        detachVve: jest.fn(),
        deleteIncident: jest.fn(),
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

    it('POST /incidents should call controller.createIncident', async () => {
        const app = buildApp();

        ctrl.createIncident.mockImplementation((req: any, res: any) =>
            res.status(201).json({ id: req.body.id })
        );

        const body = {
            id: 'INC-1',
            incidentTypeId: 'T-INC0001',
            startTime: '2025-12-25T08:30:00.000Z',
            description: 'Something happened',
            createdBy: 'user@email.com',
            scope: 'ALL_ONGOING',
            status: 'ACTIVE',
            affectedVveIds: [],
            upcomingFrom: null,
            upcomingTo: null,
            endTime: null,
        };

        const res = await request(app).post('/incidents').send(body);

        expect(res.status).toBe(201);
        expect(ctrl.createIncident).toHaveBeenCalledTimes(1);
    });

    it('GET /incidents should call controller.listIncidents', async () => {
        const app = buildApp();

        ctrl.listIncidents.mockImplementation((req: any, res: any) =>
            res.status(200).json([])
        );

        const res = await request(app)
            .get('/incidents')
            .query({
                vesselName: 'Ever Summit',
                incidentTypeId: 'T-INC0003',
                severity: 'MAJOR',
                status: 'ACTIVE',
                scope: 'SPECIFIC',
                dateFrom: '2025-12-25T00:00:00.000Z',
                dateTo: '2025-12-26T00:00:00.000Z',
                createdBy: 'user@email.com',
            });

        expect(res.status).toBe(200);
        expect(ctrl.listIncidents).toHaveBeenCalledTimes(1);
    });

    it('GET /incidents/:id should call controller.getIncidentById', async () => {
        const app = buildApp();

        ctrl.getIncidentById.mockImplementation((req: any, res: any) =>
            res.status(200).json({ id: req.params.id })
        );

        const res = await request(app).get('/incidents/INC-9');

        expect(res.status).toBe(200);
        expect(ctrl.getIncidentById).toHaveBeenCalledTimes(1);
    });

    it('PUT /incidents/:id should call controller.updateIncident', async () => {
        const app = buildApp();

        ctrl.updateIncident.mockImplementation((req: any, res: any) =>
            res.status(200).json({ id: req.params.id, updated: true })
        );

        const body = {
            description: 'Updated',
            incidentTypeId: 'T-INC0003',
            scope: 'SPECIFIC',
            affectedVveIds: ['VVE-1'],
            status: 'ACTIVE',
        };

        const res = await request(app).put('/incidents/INC-1').send(body);

        expect(res.status).toBe(200);
        expect(ctrl.updateIncident).toHaveBeenCalledTimes(1);
    });

    it('PATCH /incidents/:id/resolve should call controller.resolveIncident', async () => {
        const app = buildApp();

        ctrl.resolveIncident.mockImplementation((req: any, res: any) =>
            res.status(200).json({ id: req.params.id, status: 'RESOLVED' })
        );

        const body = { endTime: '2025-12-26T10:00:00.000Z' };

        const res = await request(app).patch('/incidents/INC-1/resolve').send(body);

        expect(res.status).toBe(200);
        expect(ctrl.resolveIncident).toHaveBeenCalledTimes(1);
    });

    it('PATCH /incidents/:id/attach-vve should call controller.attachVve', async () => {
        const app = buildApp();

        ctrl.attachVve.mockImplementation((req: any, res: any) =>
            res.status(200).json({ attached: true })
        );

        const res = await request(app)
            .patch('/incidents/INC-1/attach-vve')
            .send({ vveId: 'VVE-1' });

        expect(res.status).toBe(200);
        expect(ctrl.attachVve).toHaveBeenCalledTimes(1);
    });

    it('PATCH /incidents/:id/detach-vve should call controller.detachVve', async () => {
        const app = buildApp();

        ctrl.detachVve.mockImplementation((req: any, res: any) =>
            res.status(200).json({ detached: true })
        );

        const res = await request(app)
            .patch('/incidents/INC-1/detach-vve')
            .send({ vveId: 'VVE-1' });

        expect(res.status).toBe(200);
        expect(ctrl.detachVve).toHaveBeenCalledTimes(1);
    });

    it('DELETE /incidents/:id should call controller.deleteIncident', async () => {
        const app = buildApp();

        ctrl.deleteIncident.mockImplementation((req: any, res: any) =>
            res.status(200).json({ deleted: true })
        );

        const res = await request(app).delete('/incidents/INC-1');

        expect(res.status).toBe(200);
        expect(ctrl.deleteIncident).toHaveBeenCalledTimes(1);
    });
});
