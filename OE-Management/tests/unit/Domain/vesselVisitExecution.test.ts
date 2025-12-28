import {VesselVisitExecution} from '../../../src/domain/vesselVisitExecution/VesselVisitExecution';
import {ExecutionStatus} from '../../../src/domain/vesselVisitExecution/ExecutionStatus';
import {AuditInfo} from '../../../src/domain/AuditInfo';
import {UniqueEntityID} from '../../../src/core/domain/UniqueEntityID';

describe('VesselVisitExecution Aggregate Root', () => {

    const now = new Date();
    const arrivalTime = new Date(now.getTime() - 1000 * 60 * 60);

    const createBaseProps = () => {
        const auditDate = new Date();
        const mockAudit = new AuditInfo(
            'system@port.com',
            'Initial Creation',
            auditDate,
            auditDate,
            'system@port.com'
        );

        return {
            vvnId: 'VVN-2025-001',
            vesselId: 'VES-01',
            operationPlanId: 'PN-100',
            parentOperationPlanId: 'OPL-200',
            actualArrivalTime: arrivalTime,
            actualDockId: 'DOCK-1',
            actualCraneId: 'CRANE-1',
            actualStorageId: 'ST-1',
            actualStaffIds: ['STAFF-1'],
            status: ExecutionStatus.IN_PROGRESS,
            audit: mockAudit
        };
    };

    describe('create', () => {
        it('should create a valid VVE with mandatory fields', () => {
            const props = createBaseProps();
            const result = VesselVisitExecution.create(props);

            expect(result.isSuccess).toBe(true);
            const vve = result.getValue();
            expect(vve.status).toBe(ExecutionStatus.IN_PROGRESS);
            expect(vve.props.discrepanciesNote).toBe("Not Provided");
        });

        it('should fail if a mandatory field (VVN ID) is missing', () => {
            const props = createBaseProps();
            props.vvnId = null as any;

            const result = VesselVisitExecution.create(props);

            expect(result.isFailure).toBe(true);
            expect(result.error).toContain('Field VVN ID is missing');
        });
    });

    describe('recordBerthing', () => {
        it('should record berth time and detect dock mismatch (discrepancy)', () => {
            const vve = VesselVisitExecution.create(createBaseProps()).getValue();
            const berthTime = new Date();
            const differentDock = 'DOCK-99';

            vve.recordBerthing(berthTime, differentDock, 'user@test.com');

            expect(vve.props.actualBerthTime).toEqual(berthTime);
            expect(vve.props.actualDockId).toBe(differentDock);
            expect(vve.props.discrepanciesNote).toContain('Dock mismatch');
            expect(vve.props.audit.updatedBy).toBe('user@test.com');
        });

        it('should throw error if berth time is before arrival time', () => {
            const vve = VesselVisitExecution.create(createBaseProps()).getValue();
            const invalidBerthTime = new Date(arrivalTime.getTime() - 1000);

            expect(() => {
                vve.recordBerthing(invalidBerthTime, 'DOCK-1', 'user@test.com');
            }).toThrow("Berth time cannot be earlier than arrival time.");
        });
    });

    describe('completeExecution', () => {
        it('should transition status to COMPLETED and record timestamps', () => {
            const vve = VesselVisitExecution.create(createBaseProps()).getValue();
            const berthTime = new Date(arrivalTime.getTime() + 1000);
            vve.recordBerthing(berthTime, 'DOCK-1', 'user@test.com');

            const unberthTime = new Date(berthTime.getTime() + 1000);
            const departureTime = new Date(unberthTime.getTime() + 1000);

            vve.completeExecution(unberthTime, departureTime, 'user@test.com');

            expect(vve.status).toBe(ExecutionStatus.COMPLETED);
            expect(vve.props.actualUnberthTime).toEqual(unberthTime);
            expect(vve.props.actualDepartureTime).toEqual(departureTime);
        });

        it('should throw error if trying to complete without berthing first', () => {
            const vve = VesselVisitExecution.create(createBaseProps()).getValue();

            expect(() => {
                vve.completeExecution(new Date(), new Date(), 'user@test.com');
            }).toThrow("Cannot complete execution before recording berthing time.");
        });

        it('should throw error if chronological order is violated (departure < unberth)', () => {
            const vve = VesselVisitExecution.create(createBaseProps()).getValue();
            vve.recordBerthing(new Date(), 'DOCK-1', 'user@test.com');

            const unberth = new Date();
            const invalidDeparture = new Date(unberth.getTime() - 1000);

            expect(() => {
                vve.completeExecution(unberth, invalidDeparture, 'user@test.com');
            }).toThrow("Departure time must be after unberth time.");
        });
    });

    describe('suspendExecution', () => {
        it('should change status to SUSPENDED and update discrepancy note', () => {
            const vve = VesselVisitExecution.create(createBaseProps()).getValue();
            const reason = "Bad weather conditions";

            vve.suspendExecution(reason, 'user@test.com');

            expect(vve.status).toBe(ExecutionStatus.SUSPENDED);
            expect(vve.props.discrepanciesNote).toBe(`SUSPENDED: ${reason}`);
            expect(vve.props.audit.reason).toContain('SUSPENDED');
        });

        it('should not allow suspending an already completed execution', () => {
            const vve = VesselVisitExecution.create(createBaseProps()).getValue();
            vve.recordBerthing(new Date(), 'DOCK-1', 'user@test.com');
            vve.completeExecution(new Date(), new Date(), 'user@test.com');

            expect(() => {
                vve.suspendExecution("Too late", 'user@test.com');
            }).toThrow("Cannot suspend a VVE that is already COMPLETED.");
        });

        it('should strictly maintain the audit trail through multiple transitions', () => {
            const vve = VesselVisitExecution.create(createBaseProps()).getValue();
            const originalCreationDate = vve.props.audit.createdAt;
            
            vve.recordBerthing(new Date(), 'DOCK-2', 'user-alpha@port.com');
            expect(vve.props.audit.updatedBy).toBe('user-alpha@port.com');
            expect(vve.props.audit.reason).toContain('Actual berth time recorded');
            
            vve.suspendExecution('Mechanical Failure', 'user-beta@port.com');
            
            expect(vve.props.audit.updatedBy).toBe('user-beta@port.com');
            expect(vve.props.audit.reason).toContain('Mechanical Failure');
            expect(vve.props.audit.createdAt).toEqual(originalCreationDate);
            expect(vve.props.audit.updatedAt.getTime()).toBeGreaterThanOrEqual(originalCreationDate.getTime());
        });

    });
});