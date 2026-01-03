import 'reflect-metadata';
import { Container } from 'typedi';
import IncidentsService from '../../../src/services/incidentsService';
import { Result } from '../../../src/core/logic/Result';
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
            id: 'INC-1',
            incidentTypeId: 'T-INC0001',
            startTime: new Date().toISOString(),
            description: 'Failure',
            createdBy: 'user1',
            scope: IncidentsScope.SPECIFIC,
            status: IncidentsStatus.ACTIVE,
            affectedVveIds: ['VVE-001'] 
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

            incidentsRepoMock.save.mockImplementation(async (i: any) => i);

            const res = await service.recordIncident(baseDto);
            if (!res.isSuccess) console.log(res.error);

            expect(res.isSuccess).toBe(true);
            expect(res.getValue().id).toBe('INC-1');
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
