import { IncidentsMap } from '../../../src/mappers/IncidentsMap';
import { Incidents } from '../../../src/domain/Incidents/Incidents';
import { IncidentsTypeId } from '../../../src/domain/Incidents/IncidentsType/IncidentsTypeId';
import { IncidentTypes } from '../../../src/domain/Incidents/IncidentsType/IncidentsTypes';
import { UniqueEntityID } from '../../../src/core/domain/UniqueEntityID';

describe('IncidentsMap', () => {
    const typeCode = IncidentsTypeId.create('T-INC0001').getValue();
    const incidentType = IncidentTypes.create(
        { name: 'Crane Malfunction', description: 'Crane failure', severity: 'major', parentTypeCode: null },
        typeCode
    ).getValue();

    const startTime = new Date('2025-01-01T10:00:00Z');
    const endTime = new Date('2025-01-01T12:00:00Z');

    const incident = Incidents.create(
        {
            incidentTypeId: incidentType.code.getValue(),
            startTime,
            endTime,
            description: 'Crane stopped working',
            createdBy: 'Operator1',
            scope: 'internal',
            affectedVveIds: ['VVE-1', 'VVE-2'],
            status: 'active',
        },
        new UniqueEntityID('INC-123')
    );

    describe('toDTO', () => {
        it('should correctly map an incident to DTO', () => {
            const dto = IncidentsMap.toDTO(incident);

            expect(dto.id).toBe('INC-123');
            expect(dto.incidentTypeId).toBe('T-INC0001');
            expect(dto.startTime).toBe(startTime.toISOString());
            expect(dto.endTime).toBe(endTime.toISOString());
            expect(dto.description).toBe('Crane stopped working');
            expect(dto.createdBy).toBe('Operator1');
            expect(dto.scope).toBe('internal');
            expect(dto.affectedVveIds).toEqual(['VVE-1', 'VVE-2']);
            expect(dto.status).toBe('active');
        });
    });

    describe('toPersistence', () => {
        it('should correctly map an incident to persistence format', () => {
            const persistence = IncidentsMap.toPersistence(incident);

            expect(persistence.domainId).toBe('INC-123');
            expect(persistence.incidentTypeId).toBe('T-INC0001');
            expect(persistence.startTime).toEqual(startTime);
            expect(persistence.endTime).toEqual(endTime);
        });
    });

    describe('toDomain', () => {
        it('should reconstruct an incident from raw persistence data', () => {
            const raw = {
                domainId: 'INC-999',
                incidentTypeId: 'T-INC0001',
                startTime: startTime.toISOString(),
                endTime: endTime.toISOString(),
                description: 'Test Incident',
                createdBy: 'Operator2',
                scope: 'external',
                affectedVveIds: ['VVE-5'],
                status: 'resolved',
            };

            const domainIncident = IncidentsMap.toDomain(raw);

            expect(domainIncident).toBeInstanceOf(Incidents);
            expect(domainIncident.id.toString()).toBe('INC-999');
            expect(domainIncident.incidentTypeId).toBe('T-INC0001');
            expect(domainIncident.startTime.getTime()).toBe(startTime.getTime());
            expect(domainIncident.endTime.getTime()).toBe(endTime.getTime());
        });

        it('should return null if domain creation fails', () => {
            const invalidRaw = { domainId: 'INC-001', incidentTypeId: '', startTime: null };
            const domainIncident = IncidentsMap.toDomain(invalidRaw);
            expect(domainIncident).toBeNull();
        });
    });
});
