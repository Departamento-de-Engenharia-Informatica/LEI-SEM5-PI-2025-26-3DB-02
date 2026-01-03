import { IncidentTypes } from '../../../src/domain/Incidents/IncidentsType/IncidentsTypes';
import { IncidentsTypeId } from '../../../src/domain/Incidents/IncidentsType/IncidentsTypeId';
import { IncidentsSeverity } from '../../../src/domain/Incidents/IncidentsType/IncidentsSeverity';
import { Result } from '../../../src/core/logic/Result';

describe('IncidentTypes Aggregate', () => {
    const validProps = {
        name: 'Crane Malfunction',
        description: 'Crane failure',
        severity: IncidentsSeverity.MAJOR,
        parentTypeCode: null
    };

    const createValidCode = (id: string) => {
        const result: Result<IncidentsTypeId> = IncidentsTypeId.create(id);
        expect(result.isSuccess).toBe(true);
        return result.getValue();
    };

    describe('create', () => {
        it('should successfully create a valid IncidentType', () => {
            const code = createValidCode('T-INC0001');
            const typeResult = IncidentTypes.create(validProps, code);
            expect(typeResult.isSuccess).toBe(true);

            const type = typeResult.getValue();
            expect(type.name).toBe('Crane Malfunction');
            expect(type.description).toBe('Crane failure');
            expect(type.severity).toBe(IncidentsSeverity.MAJOR);
            expect(type.parentTypeCode).toBeNull();
            expect(type.code.getValue()).toBe('T-INC0001');
        });

        it('should fail creation if name is empty or too short', () => {
            const code = createValidCode('T-INC0002');

            let typeResult = IncidentTypes.create({ ...validProps, name: '' }, code);
            expect(typeResult.isFailure).toBe(true);

            typeResult = IncidentTypes.create({ ...validProps, name: 'A' }, code);
            expect(typeResult.isFailure).toBe(true);
        });

        it('should fail creation if description is empty', () => {
            const code = createValidCode('T-INC0003');
            const typeResult = IncidentTypes.create({ ...validProps, description: '' }, code);
            expect(typeResult.isFailure).toBe(true);
        });

        it('should fail creation if severity is missing', () => {
            const code = createValidCode('T-INC0004');
            const typeResult = IncidentTypes.create({ ...validProps, severity: undefined as any }, code);
            expect(typeResult.isFailure).toBe(true);
        });

        it('should fail if parentTypeCode equals its own code', () => {
            const code = createValidCode('T-INC0005');
            const typeResult = IncidentTypes.create({ ...validProps, parentTypeCode: 'T-INC0005' }, code);
            expect(typeResult.isFailure).toBe(true);
        });
        
        it('should preserve an existing valid custom code', () => {
            const customCode = createValidCode('T-INC1234');
            const typeResult = IncidentTypes.create(validProps, customCode);
            expect(typeResult.isSuccess).toBe(true);

            const type = typeResult.getValue();
            expect(type.code.getValue()).toBe('T-INC1234');
        });
    });

    describe('getters', () => {
        it('should correctly expose properties through getters', () => {
            const code = createValidCode('T-INC0007');
            const typeResult = IncidentTypes.create(validProps, code);
            const type = typeResult.getValue();

            expect(type.name).toBe(validProps.name);
            expect(type.description).toBe(validProps.description);
            expect(type.severity).toBe(validProps.severity);
            expect(type.parentTypeCode).toBeNull();
            expect(type.code.getValue()).toBe('T-INC0007');
        });
    });
});
