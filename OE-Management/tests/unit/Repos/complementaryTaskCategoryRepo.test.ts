import 'reflect-metadata';
import ComplementaryTaskCategoryRepo from '../../../src/repos/complementaryTaskCategoryRepo';
import { ComplementaryTaskCategory } from '../../../src/domain/complementaryTask/ComplementaryTaskCategory';
import { CTCCode } from '../../../src/domain/complementaryTask/CTCCode';
import { Container } from 'typedi';
describe('ComplementaryTaskCategoryRepo', () => {
    const mockCategorySchema: any = {
        findOne: jest.fn(),
        create: jest.fn(),
        find: jest.fn(),
    };

    let repo: ComplementaryTaskCategoryRepo;
    
    const validData = {
        domainId: 'CLEAN-01',
        name: 'Hull Cleaning Service',
        duration: 120,
        description: 'Standard cleaning'
    };

    beforeEach(() => {
        Container.reset();
        Container.set('complementaryTaskCategorySchema', mockCategorySchema);
        jest.clearAllMocks();
        repo = new ComplementaryTaskCategoryRepo();
    });

    describe('save', () => {
        it('should update existing category if found', async () => {
            const code = CTCCode.create(validData.domainId).getValue();
            const category = ComplementaryTaskCategory.create({
                name: validData.name,
                duration: validData.duration
            }, code).getValue();

            const mockDoc: any = {
                ...validData,
                save: jest.fn().mockResolvedValue(true)
            };

            mockCategorySchema.findOne.mockResolvedValue(mockDoc);

            const result = await repo.save(category);

            expect(mockDoc.save).toHaveBeenCalled();
            expect(result.code.value).toBe(validData.domainId);
        });
    });

    describe('findByCode', () => {
        it('should return domain object when found', async () => {
            mockCategorySchema.findOne.mockResolvedValue(validData);

            const res = await repo.findByCode(validData.domainId);

            expect(res).not.toBeNull();
            expect(res?.code.value).toBe(validData.domainId);
        });
    });

    describe('findAll', () => {
        it('should map all database records to domain aggregates', async () => {
            const records = [
                validData,
                { ...validData, domainId: 'REPAIR-02', name: 'General Repair' }
            ];
            mockCategorySchema.find.mockResolvedValue(records);

            const res = await repo.findAll();

            expect(res).toHaveLength(2);
            expect(res[0].code.value).toBe(validData.domainId);
            expect(res[1].code.value).toBe('REPAIR-02');
        });
    });

    describe('findByCode - Advanced', () => {
        it('should resolve correctly when passing a CTCCode instance instead of string', async () => {
            const codeVO = CTCCode.create('CLEAN-99').getValue();
            mockCategorySchema.findOne.mockResolvedValue({
                domainId: 'CLEAN-99',
                name: 'Hull Cleaning',
                duration: 60
            });

            const res = await repo.findByCode(codeVO);

            expect(mockCategorySchema.findOne).toHaveBeenCalledWith({ domainId: 'CLEAN-99' });
            expect(res?.code.value).toBe('CLEAN-99');
        });

        it('should return null if the database returns an empty result', async () => {
            mockCategorySchema.findOne.mockResolvedValue(null);

            const res = await repo.findByCode('NON-EXISTENT');

            expect(res).toBeNull();
        });
    });

    describe('save - Error Handling', () => {
        it('should throw an error if the database connection fails during findOne', async () => {
            const code = CTCCode.create('FAIL-01').getValue();
            const category = ComplementaryTaskCategory.create({
                name: 'Error Test',
                duration: 60
            }, code).getValue();

            mockCategorySchema.findOne.mockRejectedValue(new Error('Mongoose Connection Error'));

            await expect(repo.save(category)).rejects.toThrow('Mongoose Connection Error');
        });
    });

    describe('findAll - Edge Cases', () => {
        it('should return an empty array if no categories exist in the database', async () => {
            mockCategorySchema.find.mockResolvedValue([]);

            const res = await repo.findAll();

            expect(res).toBeInstanceOf(Array);
            expect(res).toHaveLength(0);
        });

        it('should skip records that fail domain validation', async () => {
            const corruptedRecords = [
                { domainId: 'CAT-001', name: 'Bad Duration', duration: -10 },
                { domainId: '', name: 'Empty Code', duration: 60 },
                {
                    domainId: 'CAT-GOOD',
                    name: 'Valid Category',
                    duration: 60,
                    description: 'This is a valid category description'
                }
            ];

            mockCategorySchema.find.mockResolvedValue(corruptedRecords);

            const res = await repo.findAll();

            expect(res).toHaveLength(1);
            expect(res[0].code.value).toBe('CAT-GOOD');
        });
    });
});