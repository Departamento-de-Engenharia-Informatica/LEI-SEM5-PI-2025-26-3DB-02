import { Request, Response, NextFunction } from 'express';
import { Result } from '../../../src/core/logic/Result';
import OperationPlansController from '../../../src/controllers/operationPlansController';
import { ALLOWED_ALGORITHMS } from '../../../src/domain/operationPlan/PlanningAlgorithm';
import { Container } from 'typedi';
import config from '../../../src/config';

describe('OperationPlansController', () => {
    let mockService: any;
    let controller: OperationPlansController;
    let req: Partial<Request>;
    let res: Partial<Response>;
    let next: NextFunction;
    let todayStr: string;

    beforeEach(() => {
        Container.reset();

        todayStr = new Date().toISOString().split('T')[0];
        
        mockService = {
            generateDailyPlans: jest.fn(),
            saveOperationPlansFromPlanning: jest.fn(),
            regeneratePlans: jest.fn(),
            getResourceUtilization: jest.fn()
        };

        Container.set(config.services.operationPlans.name, mockService);
        controller = new OperationPlansController(mockService);

        req = {
            body: {},
            headers: {},
            query: {}
        };

        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis()
        };

        next = jest.fn();
    });

    describe('generatePlans', () => {
        it('should fail (400) if algorithm is not allowed', async () => {
            req.body = { date: todayStr, algorithm: 'INVALID_ALGO' };

            await controller.generatePlans(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    error: expect.stringContaining('Invalid algorithm')
                })
            );
        });

        it('should fail (400) if date is in the past', async () => {
            req.body = { date: '2020-01-01', algorithm: ALLOWED_ALGORITHMS[0] };

            await controller.generatePlans(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    error: expect.stringContaining('is in the past')
                })
            );
        });

        it('should return 409 (Conflict) if service returns failure', async () => {
            req.body = { date: todayStr, algorithm: ALLOWED_ALGORITHMS[0] };
            mockService.generateDailyPlans.mockResolvedValue(Result.fail('Already exists'));

            await controller.generatePlans(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(409);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    error: 'Conflict'
                })
            );
        });

        it('should return 200 and plans on success', async () => {
            const mockPlans = { date: todayStr, plans: [] };
            req.body = { date: todayStr, algorithm: ALLOWED_ALGORITHMS[0] };
            mockService.generateDailyPlans.mockResolvedValue(Result.ok(mockPlans));

            await controller.generatePlans(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(mockPlans);
        });
    });

    describe('savePlans', () => {
        it('should return 201 when plans are saved successfully', async () => {
            const mockSaved = { id: 'OPL-123' };
            req.body = { date: todayStr, algorithm: ALLOWED_ALGORITHMS[0] };
            (req.headers as any)['authorization'] = 'user@port.com';
            mockService.saveOperationPlansFromPlanning.mockResolvedValue(Result.ok(mockSaved));

            await controller.savePlans(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(201);
            expect(res.json).toHaveBeenCalledWith(mockSaved);
        });

        it('should handle MongoDB duplicate key error (11000) and return 409', async () => {
            req.body = { date: todayStr, algorithm: ALLOWED_ALGORITHMS[0] };
            const mongoError = new Error('E11000 duplicate key error collection');
            (mongoError as any).code = 11000;

            mockService.saveOperationPlansFromPlanning.mockRejectedValue(mongoError);

            await controller.savePlans(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(409);
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    error: 'Conflict'
                })
            );
        });
    });

    describe('regeneratePlans', () => {
        it('should return 200 when regeneration succeeds', async () => {
            const payload = { message: 'ok', operationPlans: { id: 'OPL-1' } };
            req.body = { date: todayStr, algorithm: ALLOWED_ALGORITHMS[0] };
            (req.headers as any)['authorization'] = 'user@port.com';

            mockService.regeneratePlans.mockResolvedValue(Result.ok(payload));

            await (controller as any).regeneratePlans(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(payload);
        });

        it('should return 400 when regeneration fails with validation error', async () => {
            req.body = { date: '', algorithm: ALLOWED_ALGORITHMS[0] };
            (req.headers as any)['authorization'] = 'user@port.com';

            mockService.regeneratePlans.mockResolvedValue(Result.fail('date is required.'));

            await (controller as any).regeneratePlans(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: expect.stringContaining('date is required') });

        });
    });

    describe('getResourceUtilization', () => {
        it('should return utilization metrics with 200 OK', async () => {
            const mockUtilization = { resourceId: 'CRANE-1', value: 0.85 };
            req.query = { resourceId: 'CRANE-1', type: 'crane', startDate: '2025-12-01', endDate: '2025-12-31' } as any;
            mockService.getResourceUtilization.mockResolvedValue(Result.ok(mockUtilization));

            await controller.getResourceUtilization(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(mockUtilization);
        });

        it('should return 400 if service validation fails', async () => {
            mockService.getResourceUtilization.mockResolvedValue(Result.fail('Invalid resource type'));

            await controller.getResourceUtilization(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: 'Invalid resource type' });
        });
    });
});
