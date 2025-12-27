import { ComplementaryTaskMap } from '../../../src/mappers/ComplementaryTaskMap';
import { ComplementaryTask } from '../../../src/domain/complementaryTask/ComplementaryTask';
import { ComplementaryTaskCategory } from '../../../src/domain/complementaryTask/ComplementaryTaskCategory';
import { CTCCode } from '../../../src/domain/complementaryTask/CTCCode';
import { UniqueEntityID } from '../../../src/core/domain/UniqueEntityID';
import { TaskStatus } from '../../../src/domain/complementaryTask/TaskStatus';

describe('ComplementaryTaskMap', () => {
    
    const categoryCode = CTCCode.create('CAT-01').getValue();
    const mockCategory = ComplementaryTaskCategory.create({
        name: 'Maintenance',
        duration: 60
    }, categoryCode).getValue();

    const startTime = new Date('2025-12-27T10:00:00Z');
    const endTime = new Date('2025-12-27T11:00:00Z');

    const task = ComplementaryTask.create({
        category: mockCategory,
        responsibleTeam: 'Team Alpha',
        startTime: startTime,
        endTime: endTime,
        status: TaskStatus.ONGOING,
        impactsOperations: true,
        vveId: 'VVE-123'
    }, new UniqueEntityID('TASK-123')).getValue();

    describe('toDTO', () => {
        it('should correctly map a domain entity to a DTO', () => {
            const dto = ComplementaryTaskMap.toDTO(task);

            expect(dto.id).toBe('TASK-123');
            expect(dto.responsibleTeam).toBe('Team Alpha');
            expect(dto.category.code).toBe('CAT-01');
            expect(dto.startTime).toBe(startTime.toISOString());
            expect(dto.status).toBe('ongoing');
        });
    });

    describe('toPersistence', () => {
        it('should correctly map a domain entity to MongoDB format', () => {
            const persistence = ComplementaryTaskMap.toPersistence(task);

            expect(persistence.domainId).toBe('TASK-123');
            expect(persistence.category.domainId).toBe('CAT-01');
            expect(persistence.startTime).toEqual(startTime);
            expect(persistence.vveId).toBe('VVE-123');
        });
    });

    describe('toDomain', () => {
        it('should reconstruct a domain entity from raw data', () => {
            const raw = {
                domainId: 'TASK-999',
                category: {
                    domainId: 'CAT-01',
                    name: 'Maintenance',
                    duration: 60
                },
                responsibleTeam: 'Team Beta',
                startTime: startTime.toISOString(),
                endTime: endTime.toISOString(),
                status: 'ongoing',
                impactsOperations: false,
                vveId: 'VVE-456'
            };

            const domainEntity = ComplementaryTaskMap.toDomain(raw);

            expect(domainEntity).toBeInstanceOf(ComplementaryTask);
            expect(domainEntity.id.toString()).toBe('TASK-999');
            expect(domainEntity.props.category.code.value).toBe('CAT-01');
            expect(domainEntity.startTime).toBeInstanceOf(Date);
            expect(domainEntity.startTime.getTime()).toBe(startTime.getTime());
        });

        it('should return null if nested category mapping fails', () => {
            const rawWithInvalidCategory = {
                domainId: 'TASK-000',
                category: { domainId: '', name: 'Invalid' },
                responsibleTeam: 'Team Beta',
                startTime: new Date().toISOString(),
                status: 'ongoing',
                vveId: 'VVE-1'
            };

            const domainEntity = ComplementaryTaskMap.toDomain(rawWithInvalidCategory);

            expect(domainEntity).toBeNull();
        });

        it('should return null if domain validation fails (e.g., invalid status)', () => {
            const rawWithInvalidStatus = {
                domainId: 'TASK-000',
                category: { domainId: 'CAT-1', name: 'Valid', duration: 30 },
                responsibleTeam: 'Team Beta',
                startTime: new Date().toISOString(),
                status: 'invalid_status_string',
                vveId: 'VVE-1'
            };

            const domainEntity = ComplementaryTaskMap.toDomain(rawWithInvalidStatus);

            expect(domainEntity).toBeNull();
        });
    });
});