import { IncidentTypes } from '../../src/domain/Incidents/IncidentsType/IncidentsTypes';
import { IncidentsTypeId } from '../../src/domain/Incidents/IncidentsType/IncidentsTypeId';
import { IncidentsSeverity } from '../../src/domain/Incidents/IncidentsType/IncidentsSeverity';

describe('IncidentTypes aggregate', () => {
    it('should create a valid incident type', () => {
        // Use the constructor directly to guarantee the value
        const code = new IncidentsTypeId('T-INC0001');

        const typeOrResult = IncidentTypes.create(
            {
                name: 'Crane Malfunction',
                description: 'Crane failure',
                severity: IncidentsSeverity.MAJOR,
                parentTypeCode: null
            },
            code
        );

        expect(typeOrResult.isSuccess).toBe(true);

        const t = typeOrResult.getValue();
        expect(t.code.value).toBe('T-INC0001');
        expect(t.name).toBe('Crane Malfunction');
        expect(t.description).toBe('Crane failure');
        expect(t.severity).toBe(IncidentsSeverity.MAJOR);
        expect(t.parentTypeCode).toBeNull();
    });


    it('should fail if name is too short', () => {
        const codeOrResult = IncidentsTypeId.create('T-INC0002');
        expect(codeOrResult.isSuccess).toBe(true);

        const code = codeOrResult.getValue();

        const result = IncidentTypes.create(
            {
                name: 'No', // too short
                description: 'Valid description',
                severity: IncidentsSeverity.MINOR,
                parentTypeCode: null
            },
            code
        );

        expect(result.isFailure).toBe(true);
        expect(result.error).toBe('Incident type name is too short.');
    });

    it('should fail if description is empty', () => {
        const codeOrResult = IncidentsTypeId.create('T-INC0003');
        expect(codeOrResult.isSuccess).toBe(true);

        const code = codeOrResult.getValue();

        const result = IncidentTypes.create(
            {
                name: 'Valid Name',
                description: '', // empty
                severity: IncidentsSeverity.MINOR,
                parentTypeCode: null
            },
            code
        );

        expect(result.isFailure).toBe(true);
        expect(result.error).toBe('Incident type description is required.');
    });

    it('should fail if parentTypeCode equals code', () => {
        const codeOrResult = IncidentsTypeId.create('T-INC0004');
        expect(codeOrResult.isSuccess).toBe(true);

        const code = codeOrResult.getValue();

        const result = IncidentTypes.create(
            {
                name: 'Valid Name',
                description: 'Some description',
                severity: IncidentsSeverity.MINOR,
                parentTypeCode: 'T-INC0004' // same as code
            },
            code
        );

        expect(result.isFailure).toBe(true);
        expect(result.error).toBe('Parent type cannot be the same as the incident type.');
    });
});
