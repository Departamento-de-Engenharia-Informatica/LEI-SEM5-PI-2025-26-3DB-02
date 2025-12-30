import { Request, Response, NextFunction } from 'express';
import { Result } from '../../../src/core/logic/Result';
import ComplementaryTaskCategoryController from '../../../src/controllers/complementaryTaskCategoryController';
import { IComplementaryTaskCategoryDTO } from '../../../src/dto/IComplementaryTaskCategoryDTO';
import { Container } from 'typedi';
import config from '../../../src/config';
describe('ComplementaryTaskCategoryController', () => {
    let mockService: any;
    let controller: ComplementaryTaskCategoryController;
    let req: Partial<Request>;
    let res: Partial<Response>;
    let next: NextFunction;

    beforeEach(() => {
        Container.reset();
        
        mockService = {
            createCategory: jest.fn(),
            listAll: jest.fn()
        };
        
        Container.set(config.services.complementaryTaskCategory.name, mockService);
        controller = new ComplementaryTaskCategoryController(mockService);
        
        req = {
            body: {}
        };
        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis(),
            send: jest.fn().mockReturnThis()
        };
        next = jest.fn();
    });

    describe('createCategory', () => {
        it('should return 201 (via json) when category is successfully created', async () => {
            const dto: IComplementaryTaskCategoryDTO = {
                code: 'MAINT01',
                name: 'Maintenance',
                description: 'General maintenance'
            };
            
            mockService.createCategory.mockResolvedValue(Result.ok<IComplementaryTaskCategoryDTO>(dto));
            req.body = dto;

            await controller.createCategory(req as Request, res as Response, next);

            expect(res.json).toHaveBeenCalledWith(dto);
            expect(res.status).toHaveBeenCalledWith(201);
        });

        it('should return 400 if service fails with business error', async () => {
            const errorMsg = "Category name is too short.";
            mockService.createCategory.mockResolvedValue(Result.fail<any>(errorMsg));

            await controller.createCategory(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: errorMsg });
        });

        it('should call next(e) if an unexpected exception occurs', async () => {
            const error = new Error("Database connection lost");
            mockService.createCategory.mockRejectedValue(error);

            await controller.createCategory(req as Request, res as Response, next);

            expect(next).toHaveBeenCalledWith(error);
        });
    });

    describe('listAll', () => {
        it('should return 200 with a list of categories', async () => {
            const list: IComplementaryTaskCategoryDTO[] = [
                { code: 'MAINT01', name: 'Maint', description: 'Desc' }
            ];
            mockService.listAll.mockResolvedValue(Result.ok<IComplementaryTaskCategoryDTO[]>(list));

            await controller.listAll(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(list);
        });

        it('should return 200 with alert message if no categories are found', async () => {
            mockService.listAll.mockResolvedValue(Result.ok<IComplementaryTaskCategoryDTO[]>([]));

            await controller.listAll(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({
                alert: "No complementary task categories found.",
            });
        });

        it('should return 404 if service fails to retrieve list', async () => {
            mockService.listAll.mockResolvedValue(Result.fail<any>("Server Error"));

            await controller.listAll(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(404);
        });
    });
});