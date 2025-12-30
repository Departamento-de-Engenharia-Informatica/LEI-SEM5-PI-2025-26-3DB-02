import 'reflect-metadata';
import VVERepo from '../../../src/repos/vveRepo';
import { VesselVisitExecution } from '../../../src/domain/vesselVisitExecution/VesselVisitExecution';
import { UniqueEntityID } from '../../../src/core/domain/UniqueEntityID';
import { Container } from 'typedi';
describe('VVERepo Unit Tests', () => {
    const mockVveSchema: any = {
        findOne: jest.fn(),
        find: jest.fn(),
        create: jest.fn(),
    };

    let repo: VVERepo;
    
    const validVvePersistence = {
        domainId: 'VVE-001',
        vvnId: 'VVN-123',
        vesselId: 'VES-ALPHA',
        operationPlanId: 'PLAN-1',
        parentOperationPlanId: 'AGG-1',
        actualArrivalTime: new Date(),
        actualDockId: 'DOCK-A',
        actualCraneId: 'CRANE-1',
        actualStorageId: 'ST-1',
        actualStaffIds: ['S1'],
        status: 'IN_PROGRESS',
        audit: { createdBy: 'admin', createdAt: new Date() }
    };

    beforeEach(() => {
        Container.reset();
        Container.set('vveSchema', mockVveSchema);
        jest.clearAllMocks();
        repo = new VVERepo();
    });

    describe('save', () => {
        it('should create a new VVE if it does not exist', async () => {
            const vve = VesselVisitExecution.create({
                vvnId: validVvePersistence.vvnId,
                vesselId: validVvePersistence.vesselId,
                operationPlanId: validVvePersistence.operationPlanId,
                parentOperationPlanId: validVvePersistence.parentOperationPlanId,
                actualArrivalTime: validVvePersistence.actualArrivalTime,
                actualDockId: validVvePersistence.actualDockId,
                actualCraneId: validVvePersistence.actualCraneId,
                actualStorageId: validVvePersistence.actualStorageId,
                actualStaffIds: validVvePersistence.actualStaffIds,
                audit: { toDTO: () => ({ createdBy: 'admin' }) } as any
            }, new UniqueEntityID('VVE-001')).getValue();

            mockVveSchema.findOne.mockResolvedValue(null);
            mockVveSchema.create.mockResolvedValue(validVvePersistence);
            
            const result = await repo.save(vve);
            
            expect(mockVveSchema.create).toHaveBeenCalled();
            expect(result.id.toString()).toBe('VVE-001');
        });

        it('should update specific fields if VVE exists', async () => {
            const vve = VesselVisitExecution.create({
                ...validVvePersistence,
                audit: { toDTO: () => ({ createdBy: 'admin' }) } as any
            }, new UniqueEntityID('VVE-001')).getValue();

            const mockDocument: any = {
                ...validVvePersistence,
                save: jest.fn().mockResolvedValue(true)
            };

            mockVveSchema.findOne.mockResolvedValue(mockDocument);

            await repo.save(vve);

            expect(mockDocument.save).toHaveBeenCalled();
            expect(mockDocument.status).toBe('IN_PROGRESS');
        });
    });

    describe('findInProgressByVessel', () => {
        it('should query with status IN_PROGRESS', async () => {
            mockVveSchema.findOne.mockResolvedValue(validVvePersistence);

            const res = await repo.findInProgressByVessel('VES-ALPHA');

            expect(mockVveSchema.findOne).toHaveBeenCalledWith({
                vesselId: 'VES-ALPHA',
                status: 'IN_PROGRESS'
            });
            expect(res).not.toBeNull();
        });
    });

    describe('findAllByVvnId', () => {
        it('should return a list of VVEs for a specific VVN', async () => {
            const records = [
                validVvePersistence,
                { ...validVvePersistence, domainId: 'VVE-002' }
            ];
            mockVveSchema.find.mockResolvedValue(records);

            const results = await repo.findAllByVvnId('VVN-123');

            expect(results).toHaveLength(2);
            expect(mockVveSchema.find).toHaveBeenCalledWith({ vvnId: 'VVN-123' });
        });
    });

    describe('exists', () => {
        it('should return true if record is found', async () => {
            mockVveSchema.findOne.mockResolvedValue({ domainId: 'VVE-001' });

            const vveMock = { id: { toString: () => 'VVE-001' } } as any;

            const res = await repo.exists(vveMock);
            expect(res).toBe(true);
        });
    });
});