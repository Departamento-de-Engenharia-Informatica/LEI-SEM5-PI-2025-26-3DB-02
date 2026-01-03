import 'reflect-metadata';
import { Container } from 'typedi';
import IncidentsService from '../../../src/services/incidentsService';
import config from '../../../src/config';
import { IncidentsStatus } from '../../../src/domain/Incidents/IncidentsStatus';
import { IncidentsScope } from '../../../src/domain/Incidents/IncidentsScope';

describe('IncidentsService', () => {
    const incidentsRepoMock: any = {
        existsById: jest.fn(),
        save: jest.fn(),
        findById: jest.fn(),
        findAllWithFilters: jest.fn(),
        deleteById: jest.fn(),
        detachVve: jest.fn()
    };

    const incidentTypesRepoMock: any = {
        findByCode: jest.fn()
    };

    const vveRepoMock: any = {
        findAll: jest.fn()
    };

    let service: IncidentsService;

    beforeEach(() => {
        Container.reset();

        Container.set(config.repos.incidents.name, incidentsRepoMock);
        Container.set(config.repos.incidentTypes.name, incidentTypesRepoMock);
        Container.set(config.repos.vve.name, vveRepoMock);

        jest.clearAllMocks();
        service = new IncidentsService();
    });

    describe('recordIncident', () => {
        const baseDto: any = {
            id: 'INC-1', // required, matches IncidentsId format
            incidentTypeId: 'T-INC0001', // required
            startTime: new Date(), // required Date
            description: 'Failure', // required
            createdBy: 'user1', // required
            scope: IncidentsScope.SPECIFIC, // SPECIFIC requires affectedVveIds
            status: IncidentsStatus.ACTIVE, // required
            affectedVveIds: ['VVE-1'] // ✅ must include at least 1 for SPECIFIC
        };

        it('should fail if id already exists', async () => {
            incidentsRepoMock.existsById.mockResolvedValue(true);

            const res = await service.recordIncident(baseDto);

            expect(res.isFailure).toBe(true);
            expect(res.error).toContain('already exists');
        });

        it('should fail if incident type does not exist', async () => {
            incidentsRepoMock.existsById.mockResolvedValue(false);
            incidentTypesRepoMock.findByCode.mockResolvedValue(null);

            const res = await service.recordIncident(baseDto);

            expect(res.isFailure).toBe(true);
            expect(res.error).toContain('Incident type not found');
        });

        it('should create incident successfully', async () => {
            incidentsRepoMock.existsById.mockResolvedValue(false);
            incidentTypesRepoMock.findByCode.mockResolvedValue({ code: 'T-INC0001' });

            // Simulate save returning the domain object
            incidentsRepoMock.save.mockImplementation(async (incident: any) => incident);

            const res = await service.recordIncident(baseDto);
            if (!res.isSuccess) console.log(res.error);

            expect(res.isSuccess).toBe(true);
            expect(res.getValue().id).toBe('INC-1');
            expect(res.getValue().affectedVveIds).toEqual(['VVE-1']);
        });
    });

    describe('getIncidentById', () => {
        it('should fail if incident does not exist', async () => {
            incidentsRepoMock.findById.mockResolvedValue(null);

            const res = await service.getIncidentById('X');

            expect(res.isFailure).toBe(true);
            expect(res.error).toContain('not found');
        });
    });

    describe('deleteIncident', () => {
        it('should delete incident successfully', async () => {
            incidentsRepoMock.existsById.mockResolvedValue(true);
            incidentsRepoMock.deleteById.mockResolvedValue(true);

            const res = await service.deleteIncident('INC-1');

            expect(res.isSuccess).toBe(true);
            expect(res.getValue()).toBe(true);
        });
    });
});
