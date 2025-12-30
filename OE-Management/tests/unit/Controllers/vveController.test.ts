import { Request, Response, NextFunction } from 'express';
import { Result } from '../../../src/core/logic/Result';
import VVEController from '../../../src/controllers/vveController';
import { Container } from 'typedi';
import config from '../../../src/config';

describe('VVEController', () => {
    let mockService: any;
    let controller: VVEController;
    let req: Partial<Request>;
    let res: Partial<Response>;
    let next: NextFunction;

    const mockVveDTO = {
        vvnId: 'VVN-2025-001',
        actualArrivalTime: '2025-12-27T10:00:00Z',
        status: 'ARRIVED'
    };

    beforeEach(() => {
        Container.reset();
        
        mockService = {
            createVVE: jest.fn(),
            recordBerthing: jest.fn(),
            getAllVVEs: jest.fn(),
            completeVVE: jest.fn(),
            searchVVEs: jest.fn()
        };

        Container.set(config.services.vve.name, mockService);
        controller = new VVEController(mockService);

        req = {
            body: {},
            params: {},
            headers: { 'authorization': 'user@port.com' }
        };
        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis()
        };
        next = jest.fn();
    });

    describe('createVVE', () => {
        it('should create VVE and return 201 on success', async () => {
            req.body = { vvnId: 'VVN-01', actualArrivalTime: '2025-12-27T10:00:00Z' };
            mockService.createVVE.mockResolvedValue(Result.ok(mockVveDTO));

            await controller.createVVE(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(201);
            expect(res.json).toHaveBeenCalledWith(mockVveDTO);
        });

        it('should return 400 if required fields are missing', async () => {
            req.body = { vvnId: 'VVN-01' };

            await controller.createVVE(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: expect.any(String) });
        });
    });

    describe('recordBerthing', () => {
        it('should update berthing and return 200', async () => {
            req.params = { id: 'VVE-123' };
            req.body = { actualBerthTime: '2025-12-27T12:00:00Z', actualDockId: 'DOCK-A' };
            mockService.recordBerthing.mockResolvedValue(Result.ok({ ...mockVveDTO, status: 'BERTHED' }));

            await controller.recordBerthing(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(mockService.recordBerthing).toHaveBeenCalledWith(
                'VVE-123',
                expect.any(Date),
                'DOCK-A',
                'user@port.com'
            );
        });
    });

    describe('getAllVVEs', () => {
        it('should return 200 and list of VVEs', async () => {
            const list = [mockVveDTO];
            mockService.getAllVVEs.mockResolvedValue(Result.ok(list));

            await controller.getAllVVEs(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(list);
        });

        it('should return 200 with alert if no executions exist', async () => {
            const msg = "No vessel visit executions found.";
            mockService.getAllVVEs.mockResolvedValue(Result.fail(msg));

            await controller.getAllVVEs(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({ alert: msg });
        });
    });

    describe('completeVVE', () => {
        it('should complete VVE lifecycle and return 200', async () => {
            req.params = { id: 'VVE-123' };
            req.body = {
                actualUnberthTime: '2025-12-28T10:00:00Z',
                actualDepartureTime: '2025-12-28T11:00:00Z'
            };
            mockService.completeVVE.mockResolvedValue(Result.ok({ ...mockVveDTO, status: 'COMPLETED' }));

            await controller.completeVVE(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(mockService.completeVVE).toHaveBeenCalledWith(
                'VVE-123',
                expect.any(Date),
                expect.any(Date),
                'user@port.com'
            );
        });

        it('should return 400 if service validation fails (e.g. times out of order)', async () => {
            req.params = { id: 'VVE-123' };
            req.body = { actualUnberthTime: 'T1', actualDepartureTime: 'T2' };
            mockService.completeVVE.mockResolvedValue(Result.fail('Departure must be after unberth'));

            await controller.completeVVE(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: 'Departure must be after unberth' });
        });
    });

    describe('searchVVEs (US 4.1.10)', () => {
        const mockListDTO = [
            {
                id: 'Visit-ULCV-003-EXE-01',
                vvnId: 'Visit-ULCV-003',
                vesselId: 'Ever Summit',
                status: 'IN_PROGRESS',
                actualArrivalTime: '2025-12-25T08:30:00.000Z',
                actualBerthTime: '2025-12-26T08:30:00.000Z',
                actualDockId: 'Dock-PPX-1',
                waitingForBerthingMinutes: 1440,
                berthOccupancyMinutes: null,
                turnaroundMinutes: null,
                createdAt: '2025-12-29T15:04:10.723Z',
                updatedAt: '2025-12-29T15:04:10.729Z'
            }
        ];

        beforeEach(() => {
            // Add the service method used by the US 4.1.10 controller endpoint.
            mockService.searchVVEs = jest.fn();
        });

        it('should return 400 when date query params are invalid', async () => {
            // Controller should validate invalid Date strings before calling service.
            req.query = {
                from: 'not-a-date',
                to: '2025-12-31T23:59:59Z'
            } as any;

            // If your controller calls next(error) instead of responding, adjust expectations accordingly.
            await (controller as any).searchVVEs(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: expect.any(String) });
            expect(mockService.searchVVEs).not.toHaveBeenCalled();
        });

        it('should return 400 when from is after to', async () => {
            req.query = {
                from: '2025-12-31T23:59:59Z',
                to: '2025-12-01T00:00:00Z'
            } as any;

            await (controller as any).searchVVEs(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: expect.any(String) });
            expect(mockService.searchVVEs).not.toHaveBeenCalled();
        });

        it('should call service with parsed filters and return 200 on success', async () => {
            req.query = {
                from: '2025-12-01T00:00:00Z',
                to: '2025-12-31T23:59:59Z',
                vesselId: 'Ever Summit',
                status: 'IN_PROGRESS'
            } as any;

            mockService.searchVVEs.mockResolvedValue(Result.ok(mockListDTO));

            await (controller as any).searchVVEs(req as Request, res as Response, next);

            // Verify service receives normalized filters.
            expect(mockService.searchVVEs).toHaveBeenCalledWith({
                from: expect.any(Date),
                to: expect.any(Date),
                vesselId: 'Ever Summit',
                status: 'IN_PROGRESS'
            });

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(mockListDTO);
        });

        it('should allow searching with only status filter', async () => {
            // AC says filters are optional, so status alone must be accepted.
            req.query = { status: 'COMPLETED' } as any;

            mockService.searchVVEs.mockResolvedValue(Result.ok(mockListDTO));

            await (controller as any).searchVVEs(req as Request, res as Response, next);

            expect(mockService.searchVVEs).toHaveBeenCalledWith({
                from: undefined,
                to: undefined,
                vesselId: undefined,
                status: 'COMPLETED'
            });

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalled();
        });

        it('should return 400 when service returns failure', async () => {
            req.query = { status: 'IN_PROGRESS' } as any;

            mockService.searchVVEs.mockResolvedValue(Result.fail('Invalid filter combination'));

            await (controller as any).searchVVEs(req as Request, res as Response, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({ error: 'Invalid filter combination' });
        });
    });

});