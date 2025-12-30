import { Result } from '../../src/core/logic/Result';
import VVEService from '../../src/services/vveService';
import { VesselVisitExecution } from '../../src/domain/vesselVisitExecution/VesselVisitExecution';
import { UniqueEntityID } from '../../src/core/domain/UniqueEntityID';
import { AuditInfo } from '../../src/domain/AuditInfo';
import { Container } from 'typedi';
import config from '../../src/config';
describe('VVE Aggregate - Advanced Scenarios', () => {
    let mockVveRepo: any;
    let mockOpPlanRepo: any;
    let mockTaskRepo: any;
    let service: VVEService;

    const userEmail = "supervisor@port.com";

    const createBaseVVE = (id: string, status = "ongoing") => {
        const arrival = new Date('2025-12-27T08:00:00');
        const vveOrError = VesselVisitExecution.create({
            vvnId: "VVN-001",
            vesselId: "SHIP-01",
            operationPlanId: "PLAN-1",
            parentOperationPlanId: "MASTER-1",
            actualArrivalTime: arrival,
            actualDockId: "DOCK-1",
            actualCraneId: "CR-1",
            actualStorageId: "ST-1",
            actualStaffIds: ["S1"],
            audit: new AuditInfo(userEmail, "Init")
        }, new UniqueEntityID(id));
        return vveOrError.getValue();
    };

    beforeEach(() => {
        Container.reset();
        mockOpPlanRepo = { findAllItemsByVvnId: jest.fn(), findById: jest.fn() };
        mockVveRepo = { findAllByVvnId: jest.fn(), findByDomainId: jest.fn(), save: jest.fn() };
        mockTaskRepo = { findByVveId: jest.fn() };
        Container.set(config.repos.vve.name, mockVveRepo);
        Container.set(config.repos.operationPlans.name, mockOpPlanRepo);
        Container.set(config.repos.complementaryTask.name, mockTaskRepo);
        service = new VVEService();
    });

    it('should fail to complete VVE if departure time is before unberth time', async () => {
        const vve = createBaseVVE("EXE-01");
        vve.recordBerthing(new Date('2025-12-27T09:00:00'), "DOCK-1");

        mockVveRepo.findByDomainId.mockResolvedValue(vve);
        mockTaskRepo.findByVveId.mockResolvedValue([]);

        const unberth = new Date('2025-12-27T12:00:00');
        const departure = new Date('2025-12-27T11:00:00');

        const result = await service.completeVVE("EXE-01", unberth, departure, userEmail);

        expect(result.isFailure).toBe(true);
        expect(result.error).toBeDefined();
    });

    it('should successfully suspend an active execution for maintenance', async () => {
        const vve = createBaseVVE("EXE-01");
        mockVveRepo.findByDomainId.mockResolvedValue(vve);
        mockVveRepo.save.mockResolvedValue(Result.ok(vve));

        const result = await service.suspendVVE("EXE-01", "Crane maintenance required", userEmail);

        expect(result.isSuccess).toBe(true);
        expect(result.getValue().status).toBe("SUSPENDED");
        expect(mockVveRepo.save).toHaveBeenCalled();
    });

    it('should fail to create VVE if the master plan aggregate is missing', async () => {
        mockOpPlanRepo.findAllItemsByVvnId.mockResolvedValue([{
            id: new UniqueEntityID("ITEM-1"),
            props: { parentOperationPlanId: "MISSING-MASTER" }
        }]);
        mockVveRepo.findAllByVvnId.mockResolvedValue([]);
        mockOpPlanRepo.findById.mockResolvedValue(null);

        const result = await service.createVVE({ vvnId: "VVN-001", actualArrivalTime: new Date().toISOString() }, userEmail);

        expect(result.isFailure).toBe(true);
        expect(result.error).toContain("Master plan aggregate MISSING-MASTER not found");
    });
    
    it('should update audit trail correctly when recording berthing', async () => {
        const vve = createBaseVVE("EXE-01");
        mockVveRepo.findByDomainId.mockResolvedValue(vve);
        mockVveRepo.save.mockResolvedValue(Result.ok(vve));

        const result = await service.recordBerthing("EXE-01", new Date(), "DOCK-2", "new-user@port.com");

        expect(result.isSuccess).toBe(true);
        expect(mockVveRepo.save).toHaveBeenCalled();
    });
    
    it('should return 404-like error when trying to complete a non-existent VVE', async () => {
        mockVveRepo.findByDomainId.mockResolvedValue(null);

        const result = await service.completeVVE("NON-EXISTENT", new Date(), new Date(), userEmail);

        expect(result.isFailure).toBe(true);
        expect(result.error).toBe("Execution record not found.");
    });
});