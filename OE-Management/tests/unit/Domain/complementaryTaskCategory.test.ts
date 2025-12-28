import { ComplementaryTaskCategory } from '../../../src/domain/complementaryTask/ComplementaryTaskCategory';
import { CTCCode } from '../../../src/domain/complementaryTask/CTCCode';

describe('ComplementaryTaskCategory Aggregate Root', () => {

    const getValidCode = (codeStr: string = 'MAINT01') => {
        const result = CTCCode.create(codeStr);
        if (result.isFailure) {
            throw new Error(`Falha no setup do teste (CTCCode): ${result.error}`);
        }
        return result.getValue();
    };

    describe('create() Factory Method', () => {

        it('should successfully create a category with valid properties', () => {
            const code = getValidCode('CLEAN01');
            const props = {
                name: 'Cleaning Services',
                description: 'General cleaning tasks for the vessel',
                duration: 60
            };

            const result = ComplementaryTaskCategory.create(props, code);

            expect(result.isSuccess).toBe(true);
            const category = result.getValue();
            expect(category.name).toBe('Cleaning Services');
            expect(category.code.value).toBe('CLEAN01');
            expect(category.id.toString()).toBe('CLEAN01');
        });

        it('should fail if the category name is too short (less than 3 chars)', () => {
            const code = getValidCode('MAINT02');
            const props = {
                name: 'AB', 
                description: 'Invalid name length',
                duration: 30
            };

            const result = ComplementaryTaskCategory.create(props, code);

            expect(result.isFailure).toBe(true);
            expect(result.error).toBe("Category name is too short.");
        });

        it('should fail if the duration is zero or negative', () => {
            const code = getValidCode('MAINT03');
            const props = {
                name: 'Maintenance',
                description: 'Invalid duration',
                duration: -10
            };

            const result = ComplementaryTaskCategory.create(props, code);

            expect(result.isFailure).toBe(true);
            expect(result.error).toBe("Duration must be a positive number.");
        });

        it('should allow undefined duration if the category does not enforce it', () => {
            const code = getValidCode('FLEXI01');
            const props = {
                name: 'Flexible Task',
                description: 'No default duration',
                duration: undefined 
            };

            const result = ComplementaryTaskCategory.create(props, code);

            expect(result.isSuccess).toBe(true);
            expect(result.getValue().duration).toBeUndefined();
        });
    });

    describe('getters', () => {
        it('should correctly expose all properties after creation', () => {
            const code = getValidCode('REPAIR01');
            const props = {
                name: 'Technical Maintenance',
                description: 'Repairs for on-board equipment',
                duration: 120
            };

            const result = ComplementaryTaskCategory.create(props, code);
            const category = result.getValue();

            expect(category.name).toBe(props.name);
            expect(category.description).toBe(props.description);
            expect(category.duration).toBe(props.duration);
            expect(category.code.value).toBe('REPAIR01');
        });
    });

    describe('integrity', () => {
        it('should ensure the identity (UniqueEntityID) is exactly the CTCCode value', () => {
            const codeString = 'IDENT99';
            const code = getValidCode(codeString);
            const props = {
                name: 'Identity Test',
                description: 'Verifying ID mapping',
                duration: 10
            };

            const result = ComplementaryTaskCategory.create(props, code);
            const category = result.getValue();
            
            expect(category.id.toString()).toBe(codeString);
            expect(category.code.value).toBe(codeString);
        });
    });
});