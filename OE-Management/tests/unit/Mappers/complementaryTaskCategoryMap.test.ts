import { ComplementaryTaskCategoryMap } from '../../../src/mappers/ComplementaryTaskCategoryMap';
import { ComplementaryTaskCategory } from '../../../src/domain/complementaryTask/ComplementaryTaskCategory';
import { CTCCode } from '../../../src/domain/complementaryTask/CTCCode';

describe('ComplementaryTaskCategoryMap', () => {
    const code = CTCCode.create('CLEAN-01').getValue();
    const category = ComplementaryTaskCategory.create({
        name: 'Hull Cleaning',
        description: 'Underwater hull cleaning service',
        duration: 120
    }, code).getValue();

    describe('toDTO', () => {
        it('should correctly map a domain entity to a DTO', () => {
            const dto = ComplementaryTaskCategoryMap.toDTO(category);

            expect(dto.code).toBe('CLEAN-01');
            expect(dto.name).toBe('Hull Cleaning');
            expect(dto.duration).toBe(120);
            expect(dto.description).toBe('Underwater hull cleaning service');
        });
    });

    describe('toPersistence', () => {
        it('should correctly map a domain entity to a persistence schema', () => {
            const persistence = ComplementaryTaskCategoryMap.toPersistence(category);

            expect(persistence.domainId).toBe('CLEAN-01');
            expect(persistence.name).toBe('Hull Cleaning');
            expect(persistence.duration).toBe(120);
        });
    });

    describe('toDomain', () => {
        it('should reconstruct a domain entity from raw persistence data', () => {
            const raw = {
                domainId: 'REPAIR-02',
                name: 'Mechanical Repair',
                description: 'Engine room maintenance',
                duration: 240
            };

            const domainEntity = ComplementaryTaskCategoryMap.toDomain(raw);

            expect(domainEntity).toBeInstanceOf(ComplementaryTaskCategory);
            expect(domainEntity.code.value).toBe('REPAIR-02');
            expect(domainEntity.name).toBe('Mechanical Repair');
            expect(domainEntity.duration).toBe(240);
        });

        it('should handle raw data that uses "code" instead of "domainId"', () => {
            const raw = {
                code: 'ALT-CODE',
                name: 'Alternative Test',
                duration: 30
            };

            const domainEntity = ComplementaryTaskCategoryMap.toDomain(raw);

            expect(domainEntity.code.value).toBe('ALT-CODE');
        });

        it('should return null if domain validation fails during reconstruction', () => {
            const invalidRaw = {
                domainId: 'BAD',
                name: 'Invalid',
                duration: -50
            };

            const domainEntity = ComplementaryTaskCategoryMap.toDomain(invalidRaw);

            expect(domainEntity).toBeNull();
        });
    });
});