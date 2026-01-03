import { IncidentTypesMap } from '../../../src/mappers/IncidentTypesMap';
import { IncidentTypes } from '../../../src/domain/Incidents/IncidentsType/IncidentsTypes';
import { IncidentsTypeId } from '../../../src/domain/Incidents/IncidentsType/IncidentsTypeId';
import { IncidentsSeverity } from '../../../src/domain/Incidents/IncidentsType/IncidentsSeverity';

describe('IncidentTypesMap', () => {
    const typeCode = IncidentsTypeId.create('T-INC0002').getValue();
    const incidentType = IncidentTypes.create(
        { name: 'Engine Failure', description: 'Engine stopped', severity: IncidentsSeverity.CRITICAL, parentTypeCode: null },
        typeCode
    ).getValue();

    describe('toDTO', () => {
        it('should map IncidentTypes to DTO', () => {
            const dto = IncidentTypesMap.toDTO(incidentType);
            expect(dto.id).toBe('T-INC0002');
            expect(dto.name).toBe('Engine Failure');
            expect(dto.description).toBe('Engine stopped');
            expect(dto.severity).toBe('CRITICAL');
            expect(dto.parentTypeId).toBeUndefined();
        });
    });

    describe('toPersistence', () => {
        it('should map IncidentTypes to persistence format', () => {
            const persistence = IncidentTypesMap.toPersistence(incidentType);
            expect(persistence.domainId).toBe('T-INC0002');
            expect(persistence.name).toBe('Engine Failure');
            expect(persistence.description).toBe('Engine stopped');
            expect(persistence.severity).toBe('CRITICAL');
        });
    });

    describe('toDomain', () => {
        it('should reconstruct IncidentTypes from raw persistence', () => {
            const raw = {
                domainId: 'T-INC9999',
                name: 'Hydraulic Leak',
                description: 'Hydraulic failure',
                severity: 'major'
            };

            const domainType = IncidentTypesMap.toDomain(raw);
            expect(domainType).toBeInstanceOf(IncidentTypes);
            expect(domainType.code.getValue()).toBe('T-INC9999');
            expect(domainType.name).toBe('Hydraulic Leak');
            expect(domainType.severity).toBe('major');
        });

        it('should return null if domain creation fails', () => {
            const invalidRaw = { domainId: '', name: '', severity: 'invalid' };

            // Silencia console.error temporariamente
            const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

            const domainType = IncidentTypesMap.toDomain(invalidRaw);
            expect(domainType).toBeNull();

            // Restaura console.error
            consoleSpy.mockRestore();
        });

    });
});
