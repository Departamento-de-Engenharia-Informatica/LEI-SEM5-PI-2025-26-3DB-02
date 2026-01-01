import { VVEMap } from '../../../src/mappers/VVEMap';
import { VesselVisitExecution } from '../../../src/domain/vesselVisitExecution/VesselVisitExecution';
import { UniqueEntityID } from '../../../src/core/domain/UniqueEntityID';
import { ExecutionStatus } from '../../../src/domain/vesselVisitExecution/ExecutionStatus';
import { AuditInfo } from '../../../src/domain/AuditInfo';

describe('VVEMap', () => {

    const arrivalDate = new Date('2025-12-27T10:00:00Z');
    const berthDate = new Date('2025-12-27T11:00:00Z');
    const createdAt = new Date('2025-12-27T09:00:00Z');

    const mockAudit = new AuditInfo(
        'admin@port.com',
        'Initial record',
        createdAt,
        createdAt,
        'admin@port.com'
    );

    const vveProps = {
        vvnId: 'VVN-2025-001',
        vesselId: 'VESSEL-01',
        operationPlanId: 'PLAN-123',
        parentOperationPlanId: 'AGG-789',
        actualArrivalTime: arrivalDate,
        actualBerthTime: berthDate,
        actualDockId: 'DOCK-A',
        actualCraneId: 'CRANE-1',
        actualStorageId: 'YARD-1',
        actualStaffIds: ['S1', 'S2'],
        status: ExecutionStatus.IN_PROGRESS,
        discrepanciesNote: 'No issues',
        audit: mockAudit
    };

    const vve = VesselVisitExecution.create(vveProps, new UniqueEntityID('VVE-123')).getValue();

    describe('toDTO', () => {
        it('should map domain aggregate to DTO with ISO strings and flattened audit', () => {
            const dto = VVEMap.toDTO(vve);

            expect(dto.id).toBe('VVE-123');
            expect(dto.actualArrivalTime).toBe(arrivalDate.toISOString());
            expect(dto.actualBerthTime).toBe(berthDate.toISOString());
            expect(dto.status).toBe(ExecutionStatus.IN_PROGRESS);
            expect(dto.createdBy).toBe('admin@port.com');
            expect(dto.createdAt).toBe(createdAt.toISOString());
        });

        it('should handle optional null dates in DTO mapping', () => {
            const vveMinimal = VesselVisitExecution.create({
                ...vveProps,
                actualBerthTime: null,
                actualUnberthTime: null
            }, new UniqueEntityID('VVE-MIN')).getValue();

            const dto = VVEMap.toDTO(vveMinimal);

            expect(dto.actualBerthTime).toBeUndefined();
            expect(dto.actualUnberthTime).toBeUndefined();
        });
    });

    describe('toPersistence', () => {
        it('should map domain aggregate to persistence format keeping Date objects', () => {
            const persistence = VVEMap.toPersistence(vve);

            expect(persistence.domainId).toBe('VVE-123');
            expect(persistence.actualArrivalTime).toBeInstanceOf(Date);
            expect(persistence.actualArrivalTime.getTime()).toBe(arrivalDate.getTime());
            expect(persistence.audit.createdBy).toBe('admin@port.com');
        });
    });

    describe('toDomain', () => {
        it('should reconstruct domain aggregate from raw persistence data', () => {
            const raw = {
                domainId: 'VVE-DB-999',
                vvnId: 'VVN-DB',
                vesselId: 'VES-DB',
                operationPlanId: 'OP-1',
                parentOperationPlanId: 'AGG-1',
                actualArrivalTime: arrivalDate.toISOString(),
                actualBerthTime: berthDate.toISOString(),
                actualDockId: 'DOCK-1',
                actualCraneId: 'CRANE-1',
                actualStorageId: 'ST-1',
                actualStaffIds: ['S1'],
                status: 'IN_PROGRESS',
                discrepanciesNote: '',
                audit: {
                    createdBy: 'system',
                    reason: 'rehydration',
                    createdAt: createdAt.toISOString(),
                    updatedAt: createdAt.toISOString(),
                    updatedBy: 'system'
                }
            };

            const result = VVEMap.toDomain(raw);

            expect(result).not.toBeNull();
            expect(result).toBeInstanceOf(VesselVisitExecution);
            expect(result.id.toString()).toBe('VVE-DB-999');
        });

        it('should return error if domain validation fails during rehydration', () => {
            const rawInvalid = {
                domainId: 'VVE-FAIL',
                vvnId: "VVN-XYZ",
                audit: { createdBy: 'system', createdAt: new Date() }
            };

            expect(() => {
                VVEMap.toDomain(rawInvalid);
            }).toThrow();
        });
    });
});