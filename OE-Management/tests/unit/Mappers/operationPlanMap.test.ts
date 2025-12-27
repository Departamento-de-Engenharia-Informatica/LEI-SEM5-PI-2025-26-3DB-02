import { OperationPlanMap } from '../../../src/mappers/OperationPlanMap';
import { OperationPlan } from '../../../src/domain/operationPlan/OperationPlan';
import { UniqueEntityID } from '../../../src/core/domain/UniqueEntityID';
import { OperationPlanStatus } from '../../../src/domain/operationPlan/OperationPlanStatus';

describe('OperationPlanMap', () => {

    const planProps = {
        sequentialId: 'SEQ-001',
        vvnId: 'VVN-2025-001',
        vesselId: 'VESSEL-ALPHA',
        dockId: 'DOCK-A1',
        craneId: 'CRANE-X',
        storageId: 'YARD-B',
        staffIds: ['STAFF-01', 'STAFF-02'],
        startHour: 10,
        endHour: 15,
        arrivalHour: 8,
        desiredDepartureHour: 20,
        delayMinutes: 30,
        status: OperationPlanStatus.SCHEDULED,
        parentOperationPlanId: 'MASTER-PLAN-01'
    };

    const domainId = new UniqueEntityID('PLAN-ITEM-123');
    const operationPlan = OperationPlan.create(planProps, domainId);

    describe('toDTO', () => {
        it('should map domain entity to DTO correctly', () => {
            const dto = OperationPlanMap.toDTO(operationPlan);

            expect(dto.id).toBe('PLAN-ITEM-123');
            expect(dto.vvnId).toBe('VVN-2025-001');
            expect(dto.delayMinutes).toBe(30);
            expect(dto.status).toBe('SCHEDULED');
            expect(dto.staffIds).toContain('STAFF-01');
        });

        it('should return a placeholder ID when isPreview is true', () => {
            const dto = OperationPlanMap.toDTO(operationPlan, true);
            expect(dto.id).toBe('Item without ID for preview');
        });
    });

    describe('toPersistence', () => {
        it('should map domain entity to persistence format', () => {
            const persistence = OperationPlanMap.toPersistence(operationPlan);

            expect(persistence.domainId).toBe('PLAN-ITEM-123');
            expect(persistence.vesselId).toBe('VESSEL-ALPHA');
            expect(persistence.craneId).toBe('CRANE-X');
            expect(persistence.startHour).toBe(10);
        });

        it('should provide default values for optional empty fields', () => {
            const planMinimal = OperationPlan.create({
                ...planProps,
                craneId: undefined,
                staffIds: undefined
            }, domainId);

            const persistence = OperationPlanMap.toPersistence(planMinimal);

            expect(persistence.craneId).toBe("");
            expect(persistence.staffIds).toEqual([]);
        });
    });

    describe('toDomain', () => {
        it('should reconstruct domain entity from raw data', () => {
            const raw = {
                domainId: 'DB-ID-456',
                sequentialId: 'SEQ-100',
                vvnId: 'VVN-MATCH',
                vesselId: 'V1',
                dockId: 'D1',
                startHour: "10",
                endHour: 12,
                arrivalHour: 9,
                desiredDepartureHour: 18,
                status: 'SCHEDULED'
            };

            const result = OperationPlanMap.toDomain(raw);

            expect(result).toBeInstanceOf(OperationPlan);
            expect(result.id.toString()).toBe('DB-ID-456');
            expect(result.props.startHour).toBe(10);
        });

        it('should handle preview items by setting domainId to undefined', () => {
            const raw = {
                domainId: 'Item without ID for preview',
                vvnId: 'VVN-PREVIEW',
                vesselId: 'VES-01', 
                dockId: 'D1',      
                startHour: 10,    
                endHour: 12,     
                arrivalHour: 8,
                desiredDepartureHour: 15
            };

            const result = OperationPlanMap.toDomain(raw);

            // Se result for null aqui, o teste daria erro de "reading vvnId"
            expect(result).not.toBeNull();
            expect(result.vvnId).toBe('VVN-PREVIEW');
        });

        it('should use id as sequentialId if sequentialId is missing', () => {
            const raw = {
                id: 'AUTO-ID',
                vvnId: 'V-01',
                vesselId: 'VES-01', 
                dockId: 'D1',    
                startHour: 0,
                endHour: 1
            };

            const result = OperationPlanMap.toDomain(raw);

            expect(result).not.toBeNull();
            expect(result.sequentialId).toBe('AUTO-ID');
        });
    });
});