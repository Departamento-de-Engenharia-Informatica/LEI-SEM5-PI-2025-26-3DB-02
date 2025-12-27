import { ExecutionId } from '../../../src/domain/vesselVisitExecution/ExecutionId';

describe('ExecutionId Value Object', () => {

    describe('create()', () => {
        it('should successfully create an ExecutionId from a valid VVN ID string', () => {
            const vvnId = 'VVN-2025-001';
            const result = ExecutionId.create(vvnId);

            expect(result.isSuccess).toBe(true);
            expect(result.getValue().value).toBe(vvnId);
        });

        it('should trim whitespace from a valid ID', () => {
            const vvnId = '  VVN-999  ';
            const result = ExecutionId.create(vvnId);

            expect(result.isSuccess).toBe(true);
            expect(result.getValue().value).toBe('VVN-999');
        });

        it('should fail if vvnId is null or undefined', () => {
            expect(ExecutionId.create(null).isFailure).toBe(true);
            expect(ExecutionId.create(undefined).isFailure).toBe(true);
        });

        it('should fail if vvnId is only whitespace', () => {
            const result = ExecutionId.create('   ');
            expect(result.isFailure).toBe(true);
            expect(result.error).toBe("vvnId cannot be an empty string");
        });

        it('should fail if vvnId is an empty string', () => {
            const result = ExecutionId.create('');
            expect(result.isFailure).toBe(true);
        });
    });

    describe('Value Comparison & Equality', () => {
        it('should confirm equality for the same ID values', () => {
            const val = 'VVE-123';
            const id1 = ExecutionId.create(val).getValue();
            const id2 = ExecutionId.create(val).getValue();

            expect(id1.equals(id2)).toBe(true);
        });

        it('should confirm equality even if original strings had different spacing', () => {
            const id1 = ExecutionId.create('VVE-555').getValue();
            const id2 = ExecutionId.create('  VVE-555  ').getValue();

            expect(id1.equals(id2)).toBe(true);
        });

        it('should not be equal if values are different', () => {
            const id1 = ExecutionId.create('VVE-AAA').getValue();
            const id2 = ExecutionId.create('VVE-BBB').getValue();

            expect(id1.equals(id2)).toBe(false);
        });
    });

    describe('Immutability', () => {
        it('should return the same value through the getter', () => {
            const val = 'STABLE-ID-123';
            const id = ExecutionId.create(val).getValue();

            expect(id.value).toBe(val);
        });
    });
});