import 'reflect-metadata';
import { Result } from '../../../src/core/logic/Result';
import ComplementaryTaskCategoryService from '../../../src/services/complementaryTaskCategoryService';
import { UniqueEntityID } from '../../../src/core/domain/UniqueEntityID';
import { Container } from 'typedi';
import config from '../../../src/config';

describe('ComplementaryTaskCategoryService', () => {
    const categoryRepoMock: any = {
        findByCode: jest.fn(),
        save: jest.fn(),
        findAll: jest.fn()
    };

    let service: ComplementaryTaskCategoryService;

    beforeEach(() => {
        Container.reset();
        Container.set(config.repos.complementaryTaskCategory.name, categoryRepoMock);
        jest.clearAllMocks();
        service = new ComplementaryTaskCategoryService();
    });

    describe('createCategory', () => {
        it('should fail if duration is not a positive number', async () => {
            const dto = { code: 'CAT1', name: 'Test', duration: -10 };
            const res = await service.createCategory(dto as any);

            expect(res.isFailure).toBe(true);
            expect(res.error).toContain('positive number');
        });

        it('should fail if category code already exists', async () => {
            const dto = { code: 'EXISTING', name: 'Test', duration: 30 };
            categoryRepoMock.findByCode.mockResolvedValue({ code: 'EXISTING' });

            const res = await service.createCategory(dto as any);

            expect(res.isFailure).toBe(true);
            expect(res.error).toContain('already exists');
        });

        it('should create a category successfully', async () => {
            const dto = { code: 'CLEANING', name: 'Hull Cleaning', duration: 60, description: 'Desc' };

            categoryRepoMock.findByCode.mockResolvedValue(null);
            categoryRepoMock.save.mockResolvedValue(null);

            const res = await service.createCategory(dto as any);
            if (!res.isSuccess) console.log(res.error);

            expect(res.isSuccess).toBe(true);
        });

        it('should fail if category code is invalid (empty or malformed)', async () => {
            const dto = { code: '', name: 'Invalid Code Test', duration: 45 };
            const res = await service.createCategory(dto as any);

            expect(res.isFailure).toBe(true);
            expect(res.error).toBeDefined();
        });

        it('should handle repository errors gracefully during save', async () => {
            const dto = { code: 'VALID', name: 'Valid Name', duration: 60 };
            categoryRepoMock.findByCode.mockResolvedValue(null);
            categoryRepoMock.save.mockRejectedValue(new Error('Database connection lost'));
            await expect(service.createCategory(dto as any)).rejects.toThrow('Database connection lost');
        });
    });

    describe('listAll', () => {
        it('should return a list of categories as DTOs', async () => {
            const mockCategory = {
                code: { value: 'CAT1' },
                props: { name: 'Name', description: 'Desc', duration: 60 }
            };
            categoryRepoMock.findAll.mockResolvedValue([mockCategory]);

            const res = await service.listAll();

            expect(res.isSuccess).toBe(true);
            expect(res.getValue()).toHaveLength(1);
            expect(res.getValue()[0].code).toBe('CAT1');
        });
    });
});