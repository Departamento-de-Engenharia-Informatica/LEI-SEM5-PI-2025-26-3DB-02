import 'reflect-metadata';
import {Result} from '../../../src/core/logic/Result';
import VVEService from '../../../src/services/VVEService';
import {VesselVisitExecution} from '../../../src/domain/vesselVisitExecution/VesselVisitExecution';
import {UniqueEntityID} from '../../../src/core/domain/UniqueEntityID';
import { Container } from 'typedi';
import config from '../../../src/config';

describe('VVEService Unit Tests', () => {
    const vveRepoMock: any = {
        save: jest.fn(),
        findAllByVvnId: jest.fn(),
        findByDomainId: jest.fn(),
        findAll: jest.fn(),
    };

    const opPlanRepoMock: any = {
        findAllItemsByVvnId: jest.fn(),
        findById: jest.fn(),
    };

    const taskRepoMock: any = {
        findByVveId: jest.fn(),
    };

    let service: VVEService;

    beforeEach(() => {
        Container.reset();
        Container.set(config.repos.vve.name, vveRepoMock);
        Container.set(config.repos.operationPlans.name, opPlanRepoMock);
        Container.set(config.repos.complementaryTask.name, taskRepoMock);
        jest.clearAllMocks();
        service = new VVEService();
    });

    describe('createVVE', () => {
        it('should fail if no operation plans are found for the VVN', async () => {
            opPlanRepoMock.findAllItemsByVvnId.mockResolvedValue([]);

            const res = await service.createVVE({
                vvnId: 'VVN-FAIL',
                actualArrivalTime: new Date()
            } as any, 'user@test.com');

            expect(res.isFailure).toBe(true);
            expect(res.error).toContain('No operation plans found');
        });

        it('should fail if capacity is exhausted (all plans executed)', async () => {
            opPlanRepoMock.findAllItemsByVvnId.mockResolvedValue([{id: 'plan-1'}]);
            vveRepoMock.findAllByVvnId.mockResolvedValue([{id: 'vve-1'}]);

            const res = await service.createVVE({
                vvnId: 'VVN-FULL',
                actualArrivalTime: new Date()
            } as any, 'user@test.com');

            expect(res.isFailure).toBe(true);
            expect(res.error).toContain('Capacity exhausted');
        });
        
        it('should create VVE successfully when capacity is available', async () => {
            const vvnId = 'VVN-001';

            const mockPlanItem = {
                id: new UniqueEntityID('plan-item-1'),
                props: {
                    parentOperationPlanId: 'aggregate-1',
                    vesselId: 'VES-1',
                    dockId: 'DOCK-1',
                    craneId: 'CRANE-1',
                    storageId: 'ST-1',
                    staffIds: ['S1']
                }
            };

            const mockAggregate = {id: new UniqueEntityID('aggregate-1')};

            opPlanRepoMock.findAllItemsByVvnId.mockResolvedValue([mockPlanItem]);
            vveRepoMock.findAllByVvnId.mockResolvedValue([]);
            opPlanRepoMock.findById.mockResolvedValue(mockAggregate);
            vveRepoMock.save.mockResolvedValue(null);

            const res = await service.createVVE({
                vvnId: vvnId,
                actualArrivalTime: new Date().toISOString()
            } as any, 'user@test.com');

            expect(res.isSuccess).toBe(true);
            expect(res.getValue().vvnId).toBe(vvnId);
        });
    });

    describe('completeVVE', () => {
        it('should fail if there are pending (non-completed) tasks', async () => {
            const vveId = 'VVE-001';
            const mockVve = {
                completeExecution: jest.fn(),
                id: new UniqueEntityID(vveId)
            };
            vveRepoMock.findByDomainId.mockResolvedValue(mockVve);

            taskRepoMock.findByVveId.mockResolvedValue([
                {status: 'completed'},
                {status: 'ongoing'}
            ]);

            const res = await service.completeVVE(vveId, new Date(), new Date(), 'user@test.com');

            expect(res.isFailure).toBe(true);
            expect(res.error).toContain('pending cargo operations');
            expect(vveRepoMock.save).not.toHaveBeenCalled();
        });

        it('should complete VVE if all tasks are completed', async () => {
            const vveId = 'VVE-001';
            const mockVve = {
                completeExecution: jest.fn(),
                id: new UniqueEntityID(vveId),
                vvnId: 'VVN-001',
                vesselId: 'VES-1',
                status: 'COMPLETED',
                props: {
                    vvnId: 'VVN-001',
                    vesselId: 'VES-1',
                    actualArrivalTime: new Date(),
                    status: 'COMPLETED',
                    audit: {
                        createdBy: 'user@test.com',
                        updatedBy: 'user@test.com',
                        createdAt: new Date(),
                        updatedAt: new Date(),
                        toDTO: () => ({createdBy: 'user@test.com'})
                    }
                }
            };

            vveRepoMock.findByDomainId.mockResolvedValue(mockVve);
            taskRepoMock.findByVveId.mockResolvedValue([{status: 'completed'}]);
            vveRepoMock.save.mockResolvedValue(null);

            const res = await service.completeVVE(vveId, new Date(), new Date(), 'user@test.com');

            if (res.isFailure) console.log("Complete VVE Error:", res.error);

            expect(res.isSuccess).toBe(true);
            expect(mockVve.completeExecution).toHaveBeenCalled();
            expect(vveRepoMock.save).toHaveBeenCalled();
        });
    });

    describe('getAllVVEs', () => {
        it('should return failure message when no VVEs exist', async () => {
            vveRepoMock.findAll.mockResolvedValue([]);

            const res = await service.getAllVVEs();

            expect(res.isFailure).toBe(true);
            expect(res.error).toBe("No vessel visit executions found.");
        });
    });

    describe('searchVVEs', () => {
        /**
         * Helper to create a minimal VVE-like object for mapping/metrics.
         * We keep only the fields used by the search logic and metrics.
         */
        const makeVve = (overrides: Partial<any> = {}) => ({
            id: new UniqueEntityID(overrides.id ?? 'VVE-001'),
            props: {
                vvnId: overrides.vvnId ?? 'Visit-XXX-001',
                vesselId: overrides.vesselId ?? 'Ever Summit',
                status: overrides.status ?? 'IN_PROGRESS',
                actualArrivalTime: overrides.actualArrivalTime ?? new Date('2025-12-25T08:30:00Z'),
                actualBerthTime: overrides.actualBerthTime,
                actualUnberthTime: overrides.actualUnberthTime,
                actualDepartureTime: overrides.actualDepartureTime,
                actualDockId: overrides.actualDockId ?? 'Dock-FDR-1',
                audit: {
                    createdBy: 'user@test.com',
                    updatedBy: 'user@test.com',
                    createdAt: new Date('2025-12-29T15:04:10Z'),
                    updatedAt: new Date('2025-12-29T15:04:10Z'),
                    reason: 'Initial execution record creation',
                    toDTO: () => ({
                        createdBy: 'user@test.com',
                        createdAt: new Date('2025-12-29T15:04:10Z').toISOString(),
                        updatedBy: 'user@test.com',
                        updatedAt: new Date('2025-12-29T15:04:10Z').toISOString(),
                        reason: 'Initial execution record creation'
                    })
                }
            }
        });

        beforeEach(() => {
            // Add the missing repo method used by search
            vveRepoMock.findByFilters = jest.fn();
        });

        it('should return failure if from/to are invalid (from > to)', async () => {
            // If your service validates this, keep this test.
            // If validation is done in controller, you can remove this test and cover it there.
            const from = new Date('2025-12-31T23:59:59Z');
            const to = new Date('2025-12-01T00:00:00Z');

            const res = await (service as any).searchVVEs({ from, to });

            expect(res.isFailure).toBe(true);
            expect(res.error).toContain('from');
        });

        it('should call repo with the received filters', async () => {
            const from = new Date('2025-12-01T00:00:00Z');
            const to = new Date('2025-12-31T23:59:59Z');

            vveRepoMock.findByFilters.mockResolvedValue([
                makeVve({ id: 'VVE-101', vesselId: 'Ever Summit', status: 'IN_PROGRESS' })
            ]);

            const res = await (service as any).searchVVEs({
                from,
                to,
                vesselId: 'Ever Summit',
                status: 'IN_PROGRESS'
            });

            expect(vveRepoMock.findByFilters).toHaveBeenCalledWith({
                from,
                to,
                vesselId: 'Ever Summit',
                status: 'IN_PROGRESS'
            });

            expect(res.isSuccess).toBe(true);
            expect(Array.isArray(res.getValue())).toBe(true);
            expect(res.getValue()[0].vesselId).toBe('Ever Summit');
        });

        it('should compute waitingForBerthingMinutes when arrival and berth exist', async () => {
            // arrival: 08:30, berth: 10:00 => 90 minutes
            vveRepoMock.findByFilters.mockResolvedValue([
                makeVve({
                    id: 'VVE-WAIT-1',
                    actualArrivalTime: new Date('2025-12-25T08:30:00Z'),
                    actualBerthTime: new Date('2025-12-25T10:00:00Z')
                })
            ]);

            const res = await (service as any).searchVVEs({});
            expect(res.isSuccess).toBe(true);

            const dto = res.getValue()[0];
            expect(dto.waitingForBerthingMinutes).toBe(90);
        });

        it('should compute berthOccupancyMinutes when berth and unberth exist', async () => {
            // berth: 10:00, unberth: next day 14:00 => 28h => 1680 minutes
            vveRepoMock.findByFilters.mockResolvedValue([
                makeVve({
                    id: 'VVE-OCC-1',
                    actualBerthTime: new Date('2025-12-25T10:00:00Z'),
                    actualUnberthTime: new Date('2025-12-26T14:00:00Z')
                })
            ]);

            const res = await (service as any).searchVVEs({});
            expect(res.isSuccess).toBe(true);

            const dto = res.getValue()[0];
            expect(dto.berthOccupancyMinutes).toBe(1680);
        });

        it('should compute turnaroundMinutes when arrival and departure exist', async () => {
            // arrival: 08:30, departure: next day 15:30 => 31h => 1860 minutes
            vveRepoMock.findByFilters.mockResolvedValue([
                makeVve({
                    id: 'VVE-TURN-1',
                    actualArrivalTime: new Date('2025-12-25T08:30:00Z'),
                    actualDepartureTime: new Date('2025-12-26T15:30:00Z')
                })
            ]);

            const res = await (service as any).searchVVEs({});
            expect(res.isSuccess).toBe(true);

            const dto = res.getValue()[0];
            expect(dto.turnaroundMinutes).toBe(1860);
        });

        it('should set metrics to null when required timestamps are missing', async () => {
            vveRepoMock.findByFilters.mockResolvedValue([
                makeVve({ id: 'VVE-NULL-1' }) // no berth/unberth/departure
            ]);

            const res = await (service as any).searchVVEs({});
            expect(res.isSuccess).toBe(true);

            const dto = res.getValue()[0];
            expect(dto.waitingForBerthingMinutes).toBeNull();
            expect(dto.berthOccupancyMinutes).toBeNull();
            expect(dto.turnaroundMinutes).toBeNull();
        });
    });

});