// tests/aggregate/IncidentAggregate.test.ts
import { UniqueEntityID } from '../../src/core/domain/UniqueEntityID';

import { Incidents } from '../../src/domain/Incidents/Incidents';
import { IncidentsScope } from '../../src/domain/Incidents/IncidentsScope';
import { IncidentsStatus } from '../../src/domain/Incidents/IncidentsStatus';

describe('Incidents Aggregate', () => {
    const baseValidProps = () => ({
        incidentTypeId: 'T-INC0001',
        startTime: new Date('2025-12-25T08:30:00.000Z'),
        endTime: null,
        description: 'Crane malfunction',
        createdBy: 'user@email.com',
        affectedVveIds: [],
        scope: IncidentsScope.ALL_ONGOING,
        status: IncidentsStatus.ACTIVE,
        upcomingFrom: null,
        upcomingTo: null
    });

    it('should return null if no id is provided', () => {
        const incident = Incidents.create(baseValidProps() as any);
        expect(incident).toBeNull();
    });

    it('should create a valid incident when id is provided', () => {
        const incident = Incidents.create(
            baseValidProps() as any,
            new UniqueEntityID('INC-001')
        );

        expect(incident).not.toBeNull();
        expect(incident!.description).toBe('Crane malfunction');
        expect(incident!.createdBy).toBe('user@email.com');
        expect(incident!.scope).toBe(IncidentsScope.ALL_ONGOING);
        expect(incident!.status).toBe(IncidentsStatus.ACTIVE);
    });

    it('should attach and detach VVE ids only when scope is SPECIFIC', () => {
        const incident = Incidents.create(
            {
                ...baseValidProps(),
                scope: IncidentsScope.SPECIFIC,
                affectedVveIds: ['VVE-1']
            } as any,
            new UniqueEntityID('INC-002')
        );

        expect(incident).not.toBeNull();

        // attach
        expect(incident!.attachVve('VVE-2')).toBe(true);
        expect(incident!.affectedVveIds).toEqual(['VVE-1', 'VVE-2']);

        // attach duplicate = no-op success
        expect(incident!.attachVve('VVE-2')).toBe(true);
        expect(incident!.affectedVveIds).toEqual(['VVE-1', 'VVE-2']);

        // detach existing
        expect(incident!.detachVve('VVE-1')).toBe(true);
        expect(incident!.affectedVveIds).toEqual(['VVE-2']);

        // detach non-existing = no-op success
        expect(incident!.detachVve('VVE-404')).toBe(true);
        expect(incident!.affectedVveIds).toEqual(['VVE-2']);

        // ❗ cannot detach last remaining VVE
        expect(incident!.detachVve('VVE-2')).toBe(false);
        expect(incident!.affectedVveIds).toEqual(['VVE-2']);
    });


    it('should not attach VVE when scope is not SPECIFIC', () => {
        const incident = Incidents.create(
            {
                ...baseValidProps(),
                scope: IncidentsScope.ALL_ONGOING,
                affectedVveIds: []
            } as any,
            new UniqueEntityID('INC-003')
        );

        expect(incident).not.toBeNull();
        expect(incident!.attachVve('VVE-1')).toBe(false);
        expect(incident!.affectedVveIds).toEqual([]);
    });

    it('should resolve an ACTIVE incident', () => {
        const incident = Incidents.create(
            baseValidProps() as any,
            new UniqueEntityID('INC-004')
        );

        expect(incident).not.toBeNull();

        expect(incident!.resolve(new Date())).toBe(true);
        expect(incident!.status).toBe(IncidentsStatus.RESOLVED);

        // second resolve still returns true (current behavior)
        expect(incident!.resolve(new Date())).toBe(true);
    });

    it('should reject resolving with null endTime', () => {
        const incident = Incidents.create(
            baseValidProps() as any,
            new UniqueEntityID('INC-005')
        );

        expect(incident).not.toBeNull();
        expect(incident!.resolve(null as any)).toBe(false);
    });
});
