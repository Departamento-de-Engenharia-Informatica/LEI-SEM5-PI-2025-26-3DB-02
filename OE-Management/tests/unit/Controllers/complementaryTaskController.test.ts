import { Request, Response, NextFunction } from 'express';
import { Result } from '../../../src/core/logic/Result';
import ComplementaryTaskController from '../../../src/controllers/complementaryTaskController';
import { IComplementaryTaskDTO } from '../../../src/dto/IComplementaryTaskDTO';
import { Container } from 'typedi';
import config from '../../../src/config';
describe('ComplementaryTaskController', () => {
    let mockService: any;
    let controller: ComplementaryTaskController;
    let req: Partial<Request>;
    let res: Partial<Response>;
    let next: NextFunction;

    const mockTaskDTO: IComplementaryTaskDTO = {
        id: 'CT-12345',
        categoryName: 'Hull Cleaning',
        responsibleTeam: 'Team Alpha',
        startTime: '2025-12-27T10:00:00Z',
        status: 'ongoing',
        impactsOperations: true,
        vveId: 'VVE-999'
    };

    beforeEach(() => {
        Container.reset();
        
        mockService = {
            recordTask: jest.fn(),
            listTasks: jest.fn(),
            updateTask: jest.fn()
        };

        Container.set(config.services.complementaryTask.name, mockService);
        controller = new ComplementaryTaskController(mockService);

        req = {
            body: {},
            query: {}
        };
        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis()
        };
        next = jest.fn();
    });

    describe('createTask', () => {
        it('should return 201 when task is recorded successfully', async () => {
            mockService.recordTask.mockResolvedValue(Result.ok<IComplementaryTaskDTO>(mockTaskDTO));
            req.body = mockTaskDTO;

            await controller.createTask(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(201);
            expect(res.json).toHaveBeenCalledWith(mockTaskDTO);
        });

        it('should return 400 when service fails to record task', async () => {
            const errorMsg = "Start time is required";
            mockService.recordTask.mockResolvedValue(Result.fail<any>(errorMsg));

            await controller.createTask(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: errorMsg });
        });
    });

    describe('listTasks', () => {
        it('should return 200 with tasks when filters match', async () => {
            const list = [mockTaskDTO];
            req.query = { vveId: 'VVE-999' };
            mockService.listTasks.mockResolvedValue(Result.ok<IComplementaryTaskDTO[]>(list));

            await controller.listTasks(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(list);
            expect(mockService.listTasks).toHaveBeenCalledWith(expect.objectContaining({
                vveId: 'VVE-999'
            }));
        });

        it('should return 200 with a message if no tasks are found', async () => {
            mockService.listTasks.mockResolvedValue(Result.ok<IComplementaryTaskDTO[]>([]));

            await controller.listTasks(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({
                message: "No complementary tasks have been found."
            });
        });
    });

    describe('updateTask', () => {
        it('should return 200 when task is updated successfully', async () => {
            mockService.updateTask.mockResolvedValue(Result.ok<IComplementaryTaskDTO>(mockTaskDTO));
            req.body = { id: 'CT-12345', responsibleTeam: 'New Team' };

            await controller.updateTask(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(mockTaskDTO);
        });

        it('should return 404 when task to update is not found', async () => {
            const failResult = Result.fail<any>("Task not found");
            mockService.updateTask.mockResolvedValue(failResult);

            await controller.updateTask(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(404);
            expect(res.json).toHaveBeenCalledWith({ error: "Task not found" });
        });

        it('should catch exceptions and call next()', async () => {
            const error = new Error("Unexpected error");
            mockService.updateTask.mockRejectedValue(error);

            await controller.updateTask(req as Request, res as Response, next);

            expect(next).toHaveBeenCalledWith(error);
        });
    });
});