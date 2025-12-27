import { OperationPlanId } from '../../../src/domain/operationPlan/OperationPlanId';
import { UniqueEntityID } from '../../../src/core/domain/UniqueEntityID';

describe('OperationPlanId Value Object', () => {
    describe('create()', () => {
        it('should generate a new ID with PN- prefix when no ID is provided', () => {
            const opId = OperationPlanId.create();

            expect(opId.value).toMatch(/^PN-[A-Z0-9]{6}$/);
        });

        it('should generate a new PN- ID if a long UUID string is provided', () => {
            const longUuid = 'eb9b4661-1234-4d1a-8588-757766554433';
            const opId = OperationPlanId.create(longUuid);

            expect(opId.value).toMatch(/^PN-/);
            expect(opId.value.length).toBe(9); 
        });

        it('should preserve an existing valid PN- ID string', () => {
            const existing = 'PN-ABC123';
            const opId = OperationPlanId.create(existing);

            expect(opId.value).toBe(existing);
        });

        it('should preserve value when passing a UniqueEntityID instance', () => {
            const uid = new UniqueEntityID('PN-TEST');
            const opId = OperationPlanId.create(uid);

            expect(opId.value).toBe('PN-TEST');
        });

        it('should generate a new PN- ID when the input string is exactly 21 characters', () => {
            const borderlineId = 'ABCDE12345ABCDE12345X';
            const opId = OperationPlanId.create(borderlineId);

            expect(opId.value).toMatch(/^PN-/);
            expect(opId.value).not.toBe(borderlineId);
        });

        it('should preserve the ID when the input string is exactly 20 characters', () => {
            const limitId = 'ABCDE12345ABCDE12345';
            const opId = OperationPlanId.create(limitId);

            expect(opId.value).toBe(limitId);
        });
    });
});