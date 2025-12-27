import { ComplementaryTaskId } from '../../../src/domain/complementaryTask/ComplementaryTaskId';
import { UniqueEntityID } from '../../../src/core/domain/UniqueEntityID';

describe('ComplementaryTaskId Value Object', () => {
    describe('create()', () => {
        it('should generate a new ID with CT- prefix when no ID is provided', () => {
            const taskId = ComplementaryTaskId.create();

            expect(taskId.value).toMatch(/^CT-[A-Z0-9]{8}$/);
        });

        it('should generate a new ID with CT- prefix when a long UUID is provided', () => {
            const longUuid = '550e8400-e29b-41d4-a716-446655440000';
            const taskId = ComplementaryTaskId.create(longUuid);

            expect(taskId.value).toMatch(/^CT-/);
            expect(taskId.value.length).toBeLessThan(longUuid.length);
        });

        it('should preserve an existing short business ID', () => {
            const existingId = 'CT-REPAIR-01';
            const taskId = ComplementaryTaskId.create(existingId);

            expect(taskId.value).toBe(existingId);
        });

        it('should handle UniqueEntityID instance and extract its string value', () => {
            const uid = new UniqueEntityID('CT-EXISTING');
            const taskId = ComplementaryTaskId.create(uid);

            expect(taskId.value).toBe('CT-EXISTING');
        });
    });

    describe('toString()', () => {
        it('should return the string value of the ID', () => {
            const taskId = ComplementaryTaskId.create('CT-123');
            expect(taskId.toString()).toBe('CT-123');
        });
    });
});