import { CTCCode } from '../../../src/domain/complementaryTask/CTCCode';

describe('CTCCode Value Object', () => {

    describe('create()', () => {
        it('should successfully create a valid code with 5 or more characters', () => {
            const validString = 'MAINT01';
            const result = CTCCode.create(validString);

            expect(result.isSuccess).toBe(true);
            expect(result.getValue().value).toBe(validString);
        });

        it('should fail if the code is empty or null', () => {
            const result = CTCCode.create('');

            expect(result.isFailure).toBe(true);
            expect(result.error).toBe("Category code must be defined.");
        });

        it('should fail if the code has less than 5 characters', () => {
            const shortCode = 'FAIL';
            const result = CTCCode.create(shortCode);

            expect(result.isFailure).toBe(true);
            expect(result.error).toBe("Category code must have a minimum length of 5 characters.");
        });

        it('should fail if the code is undefined', () => {
            const result = CTCCode.create(undefined as any);

            expect(result.isFailure).toBe(true);
            expect(result.error).toBe("Category code must be defined.");
        });
    });

    describe('equality (ValueObject properties)', () => {
        it('should recognize two identical codes as equal', () => {
            const code1 = CTCCode.create('CLEAN01').getValue();
            const code2 = CTCCode.create('CLEAN01').getValue();

            expect(code1.equals(code2)).toBe(true);
        });

        it('should recognize different codes as unequal', () => {
            const code1 = CTCCode.create('CLEAN01').getValue();
            const code2 = CTCCode.create('MAINT01').getValue();

            expect(code1.equals(code2)).toBe(false);
        });
    });
});