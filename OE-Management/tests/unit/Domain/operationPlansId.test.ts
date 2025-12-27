import { OperationPlansId } from '../../../src/domain/operationPlan/OperationPlansId';
import { UniqueEntityID } from '../../../src/core/domain/UniqueEntityID';

describe('OperationPlansId Value Object', () => {
    describe('create()', () => {
        it('should generate a new ID with OPL- prefix and 8 characters when no ID provided', () => {
            const oplId = OperationPlansId.create();

            expect(oplId.value).toMatch(/^OPL-[A-Z0-9]{8}$/);
        });

        it('should use the provided string ID as is', () => {
            const customId = 'OPL-20251227-V1';
            const oplId = OperationPlansId.create(customId);

            expect(oplId.value).toBe(customId);
        });

        it('should extract string value from UniqueEntityID object', () => {
            const uid = new UniqueEntityID('OPL-DATABASE-001');
            const oplId = OperationPlansId.create(uid);

            expect(oplId.value).toBe('OPL-DATABASE-001');
        });
    });

    describe('toString()', () => {
        it('should return the internal value as a string', () => {
            const idValue = 'OPL-MOCK';
            const oplId = OperationPlansId.create(idValue);

            expect(oplId.toString()).toBe(idValue);
            expect(typeof oplId.toString()).toBe('string');
        });
    });

    describe('Value Equality', () => {
        it('should confirm that two OPL IDs with the same string are equal', () => {
            const rawId = 'OPL-20251227';
            const id1 = OperationPlansId.create(rawId);
            const id2 = OperationPlansId.create(rawId);

            expect(id1.equals(id2)).toBe(true);
        });

        it('should confirm that two OPL IDs with different strings are NOT equal', () => {
            const id1 = OperationPlansId.create('OPL-AAA');
            const id2 = OperationPlansId.create('OPL-BBB');

            expect(id1.equals(id2)).toBe(false);
        });
    });
});