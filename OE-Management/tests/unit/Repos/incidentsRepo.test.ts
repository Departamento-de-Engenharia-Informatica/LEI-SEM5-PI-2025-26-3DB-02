import 'reflect-metadata';
import IncidentsRepo from '../../../src/repos/incidentsRepo';
import { Incidents } from '../../../src/domain/Incidents/Incidents';
import { IncidentsTypeId } from '../../../src/domain/Incidents/IncidentsType/IncidentsTypeId';
import { IncidentTypes } from '../../../src/domain/Incidents/IncidentsType/IncidentsTypes';
import { UniqueEntityID } from '../../../src/core/domain/UniqueEntityID';
import { Container } from 'typedi';

describe('IncidentsRepo', () => {
    const mockSchema: any = {
        findOne: jest.fn(),
        find: jest.fn(),
        create: jest.fn(),
        exists: jest.fn(),
        updateOne: jest.fn(),
        deleteOne: jest.fn(),
    };

    let repo: IncidentsRepo;

    const typeId = IncidentsTypeId.create('T-INC001').getValue();
    const incidentType = IncidentTypes.create(
        { name: 'Test Incident', description: 'Desc', severity: 'major', parentTypeCode: null },
        typeId
    ).getValue();

    const incidentProps = {
        incidentTypeId: incidentType.code.getValue(),
        startTime: new Date('2025-01-01T10:00:00Z'),
        endTime: new Date('2025-01-01T12:00:00Z'),
        description: 'Something happened',
        createdBy: 'Operator1',
        scope: 'internal',
        affectedVveIds: ['VVE-1'],
        status: 'active',
        durationMinutes: 120
    };

    const incident = Incidents.create(incidentProps, new UniqueEntityID('INC-123'));

    beforeEach(() => {
        Container.reset();
        Container.set('incidentsSchema', mockSchema);
        jest.clearAllMocks();
        repo = new IncidentsRepo();
    });

    describe('save', () => {
        it('should create a new incident if not exists', async () => {
            mockSchema.findOne.mockResolvedValue(null);
            mockSchema.create.mockResolvedValue({ ...incidentProps, domainId: 'INC-123' });

            const result = await repo.save(incident);

            expect(mockSchema.create).toHaveBeenCalled();
            expect(result?.id.toString()).toBe('INC-123');
        });

        it('should update existing incident if found', async () => {
            const mockDoc: any = {
                domainId: 'INC-123',            // <-- importante!
                ...incidentProps,
                save: jest.fn().mockResolvedValue(true)
            };

            mockSchema.findOne.mockResolvedValue(mockDoc);

            const result = await repo.save(incident);

            expect(mockDoc.save).toHaveBeenCalled();
            expect(result?.id.toString()).toBe('INC-123'); // agora funciona
        });

    });

    describe('findById', () => {
        it('should return incident if found', async () => {
            mockSchema.findOne.mockResolvedValue({ ...incidentProps, domainId: 'INC-123' });

            const result = await repo.findById('INC-123');

            expect(result).not.toBeNull();
            expect(result?.id.toString()).toBe('INC-123');
        });

        it('should return null if not found', async () => {
            mockSchema.findOne.mockResolvedValue(null);
            const result = await repo.findById('UNKNOWN');
            expect(result).toBeNull();
        });
    });

    describe('findAll', () => {
        it('should map all records to domain', async () => {
            mockSchema.find.mockResolvedValue([
                { ...incidentProps, domainId: 'INC-123' },
                { ...incidentProps, domainId: 'INC-456' }
            ]);

            const res = await repo.findAll();
            expect(res).toHaveLength(2);
            expect(res[0].id.toString()).toBe('INC-123');
            expect(res[1].id.toString()).toBe('INC-456');
        });
    });

    describe('findAllWithFilters', () => {
        it('should pass correct query to find', async () => {
            mockSchema.find.mockResolvedValue([incidentProps]);

            const filters = { status: 'active', vveIds: ['VVE-1'] };
            await repo.findAllWithFilters(filters);

            expect(mockSchema.find).toHaveBeenCalledWith({
                status: 'active',
                affectedVveIds: { $in: ['VVE-1'] }
            });
        });
    });

    describe('deleteById', () => {
        it('should return true if deleted', async () => {
            mockSchema.deleteOne.mockResolvedValue({ deletedCount: 1 });

            const res = await repo.deleteById('INC-123');
            expect(res).toBe(true);
        });

        it('should return false if not deleted', async () => {
            mockSchema.deleteOne.mockResolvedValue({ deletedCount: 0 });

            const res = await repo.deleteById('INC-123');
            expect(res).toBe(false);
        });
    });
});
