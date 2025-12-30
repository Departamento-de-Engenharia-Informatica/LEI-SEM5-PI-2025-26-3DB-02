import { Result } from '../../src/core/logic/Result';
import ComplementaryTaskCategoryService from '../../src/services/complementaryTaskCategoryService';
import { ComplementaryTaskCategory } from '../../src/domain/complementaryTask/ComplementaryTaskCategory';
import { CTCCode } from '../../src/domain/complementaryTask/CTCCode';
import { Container } from 'typedi';
import config from '../../src/config';
describe('ComplementaryTaskCategory Aggregate Integration', () => {
    let mockRepo: any;
    let service: ComplementaryTaskCategoryService;

    beforeEach(() => {
        Container.reset();
        
        jest.clearAllMocks();

        mockRepo = {
            findByCode: jest.fn().mockResolvedValue(null),
            save: jest.fn().mockResolvedValue(Result.ok()),
            findAll: jest.fn().mockResolvedValue([])
        };
        
        Container.set(config.repos.complementaryTaskCategory.name, mockRepo);
        service = new ComplementaryTaskCategoryService();
    });

    describe('createCategory', () => {
        it('should successfully create a category when data is valid and code is unique', async () => {
            const dto = {
                code: 'MAINT-01',
                name: 'Maintenance',
                description: 'General equipment maintenance',
                duration: 60
            };

            const result = await service.createCategory(dto);

            expect(result.isSuccess).toBe(true);
            expect(result.getValue().code).toBe('MAINT-01');
            expect(mockRepo.save).toHaveBeenCalled();
        });

        it('should fail if duration is zero or negative', async () => {
            const dto = {
                code: 'CLEAN-01',
                name: 'Cleaning',
                description: 'Cleaning',
                duration: 0 // INVÁLIDO
            };

            const result = await service.createCategory(dto);

            expect(result.isFailure).toBe(true);
            expect(result.error).toContain("positive number");
            expect(mockRepo.save).not.toHaveBeenCalled();
        });

        it('should fail if category code already exists', async () => {
            const existingCode = CTCCode.create('DUPLICATE').getValue();
            mockRepo.findByCode.mockResolvedValue({ id: existingCode });

            const dto = {
                code: 'DUPLICATE',
                name: 'Test',
                description: 'Test',
                duration: 30
            };

            const result = await service.createCategory(dto);

            expect(result.isFailure).toBe(true);
            expect(result.error).toContain('already exists');
        });

        it('should fail if the CTCCode Value Object validation fails', async () => {
            const dto = {
                code: '',
                name: 'Test',
                description: 'Test',
                duration: 30
            };

            const result = await service.createCategory(dto);

            expect(result.isFailure).toBe(true);
            expect(mockRepo.save).not.toHaveBeenCalled();
        });
    });

    describe('listAll', () => {
        it('should return all categories mapped to DTOs', async () => {
            const code = CTCCode.create('CAT-01').getValue();
            const category = ComplementaryTaskCategory.create({
                name: 'Name',
                description: 'Desc',
                duration: 45
            }, code).getValue();

            mockRepo.findAll.mockResolvedValue([category]);

            const result = await service.listAll();

            expect(result.isSuccess).toBe(true);
            expect(result.getValue().length).toBe(1);
            expect(result.getValue()[0].code).toBe('CAT-01');
        });

        it('should return an empty list if no categories are found', async () => {
            mockRepo.findAll.mockResolvedValue([]);

            const result = await service.listAll();

            expect(result.isSuccess).toBe(true);
            expect(result.getValue()).toEqual([]);
        });
    });
});