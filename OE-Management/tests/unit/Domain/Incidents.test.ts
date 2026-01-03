import { Incidents } from '../../../src/domain/Incidents/Incidents';
import { IncidentsStatus } from '../../../src/domain/Incidents/IncidentsStatus';
import { IncidentsScope } from '../../../src/domain/Incidents/IncidentsScope';
import { UniqueEntityID } from '../../../src/core/domain/UniqueEntityID';

describe('Incidents Entity', () => {
    const createValidProps = () => ({
        incidentTypeId: 'T-INC0001',
        startTime: new Date('2026-01-01T10:00:00Z'),
        endTime: null,
        description: 'Test incident',
        createdBy: 'user@example.com',
        scope: IncidentsScope.SPECIFIC,
        affectedVveIds: ['VVE-001'],
        status: IncidentsStatus.PENDING,
        upcomingFrom: null,
        upcomingTo: null,
        durationMinutes: null
    });

    describe('create', () => {
        it('should create a valid incident when all props and id are provided', () => {
            const id = new UniqueEntityID('INC-0001');
            const incident = Incidents.create(createValidProps(), id);

            expect(incident).not.toBeNull();
            expect(incident?.incidentId.value).toBe('INC-0001');
            expect(incident?.description).toBe('Test incident');
        });

        it('should return null if required fields are missing', () => {
            const props = createValidProps();
            props.incidentTypeId = '';
            const id = new UniqueEntityID('INC-0002');
            const incident = Incidents.create(props, id);

            expect(incident).toBeNull();
        });

        it('should return null if endTime is before startTime', () => {
            const props = createValidProps();
            props.endTime = new Date('2025-12-31T10:00:00Z');
            const id = new UniqueEntityID('INC-0003');
            const incident = Incidents.create(props, id);

            expect(incident).toBeNull();
        });
    });

    describe('resolve', () => {
        it('should mark an incident as RESOLVED and compute duration', () => {
            const id = new UniqueEntityID('INC-0004');
            const props = createValidProps();
            const incident = Incidents.create(props, id)!;

            const endTime = new Date('2026-01-01T12:00:00Z');
            const result = incident.resolve(endTime);

            expect(result).toBe(true);
            expect(incident.status).toBe(IncidentsStatus.RESOLVED);
            expect(incident.durationMinutes).toBe(120);
        });
    });

    describe('attachVve / detachVve', () => {
        let incident: Incidents;

        beforeEach(() => {
            const id = new UniqueEntityID('INC-0005');
            incident = Incidents.create(createValidProps(), id)!;
        });

        it('should attach a new VVE ID', () => {
            const attached = incident.attachVve('VVE-002');
            expect(attached).toBe(true);
            expect(incident.affectedVveIds).toContain('VVE-002');
        });

        it('should not detach last VVE ID', () => {
            const detached = incident.detachVve('VVE-001');
            expect(detached).toBe(false);
        });

        it('should not attach/detach if incident is resolved', () => {
            incident.resolve(new Date('2026-01-01T12:00:00Z'));
            expect(incident.attachVve('VVE-003')).toBe(false);
            expect(incident.detachVve('VVE-001')).toBe(false);
        });
    });
});
