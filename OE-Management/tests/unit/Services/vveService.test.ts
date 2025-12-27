import 'reflect-metadata';
import {Result} from '../../../src/core/logic/Result';
import VVEService from '../../../src/services/VVEService';
import {VesselVisitExecution} from '../../../src/domain/vesselVisitExecution/VesselVisitExecution';
import {UniqueEntityID} from '../../../src/core/domain/UniqueEntityID';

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
        jest.clearAllMocks();
        service = new VVEService(vveRepoMock, opPlanRepoMock, taskRepoMock);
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
});