import { OperationPlansMap } from '../../../src/mappers/OperationPlansMap';
import { OperationPlans } from '../../../src/domain/operationPlan/OperationPlans';
import { OperationPlan } from '../../../src/domain/operationPlan/OperationPlan';
import { UniqueEntityID } from '../../../src/core/domain/UniqueEntityID';
import { OperationPlanStatus } from '../../../src/domain/operationPlan/OperationPlanStatus';

describe('OperationPlansMap', () => {
    
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + 1);
    const expectedDateStr = targetDate.toISOString().split('T')[0];

    const mockPlanItem = OperationPlan.create({
        sequentialId: 'SEQ-1',
        vvnId: 'VVN-1',
        vesselId: 'V1',
        dockId: 'D1',
        startHour: 10,
        endHour: 12,
        arrivalHour: 8,
        desiredDepartureHour: 18,
        status: OperationPlanStatus.SCHEDULED
    }, new UniqueEntityID('ITEM-1'));

    const aggregateProps = {
        targetDay: targetDate,
        totalDelayMinutes: 45,
        algorithm: 'daily',
        plans: [mockPlanItem],
        warnings: ['Staff shortage']
    };

    const aggregate = OperationPlans.create(
        aggregateProps,
        'admin@port.com',
        new UniqueEntityID('OP-AGG-123')
    ).getValue();

    describe('toDTO', () => {
        it('should map the aggregate and flatten audit info', () => {
            const dto = OperationPlansMap.toDTO(aggregate);

            expect(dto.id).toBe('OP-AGG-123');
            expect(dto.targetDay).toBe(expectedDateStr);
            expect(dto.createdBy).toBe('admin@port.com');
            expect(dto.plans).toHaveLength(1);
            expect(dto.plans[0].vvnId).toBe('VVN-1');
            expect(dto.warnings).toContain('Staff shortage');
        });

        it('should handle preview state for child items', () => {
            const previewAggregate = OperationPlans.create(
                aggregateProps,
                'admin@port.com',
                new UniqueEntityID('Without ID just for preview')
            ).getValue();

            const dto = OperationPlansMap.toDTO(previewAggregate);

            expect(dto.plans[0].id).toBe('Item without ID for preview');
        });
    });

    describe('toPersistence', () => {
        it('should map aggregate to database schema with deep audit info', () => {
            const persistence = OperationPlansMap.toPersistence(aggregate);

            expect(persistence.domainId).toBe('OP-AGG-123');
            expect(persistence.targetDay).toEqual(targetDate);
            expect(persistence.audit.createdBy).toBe('admin@port.com');
            expect(persistence.audit).toHaveProperty('createdAt');
            expect(persistence.plans).toHaveLength(1);
        });
    });

    describe('toDomain', () => {
        it('should reconstruct aggregate from raw database record', () => {
            const todayISO = new Date().toISOString();
            const raw = {
                domainId: 'DB-ID-789',
                targetDay: todayISO,
                totalDelayMinutes: 10,
                algorithm: 'daily',
                createdBy: 'system-user',
                plans: [
                    { domainId: 'ITEM-1', vvnId: 'VVN-1', vesselId: 'V1', startHour: 5, endHour: 7 }
                ],
                warnings: []
            };

            const result = OperationPlansMap.toDomain(raw);

            expect(result).toBeInstanceOf(OperationPlans);
            expect(result.id.toString()).toBe('DB-ID-789');
            expect(result.plans).toHaveLength(1);
            expect(result.audit.createdBy).toBe('system-user');
        });

        it('should trigger new ID generation if raw ID is the preview string', () => {
            const rawPreview = {
                domainId: 'Without ID just for preview',
                targetDay: new Date().toISOString(),
                algorithm: 'daily',
                createdBy: 'user'
            };

            const result = OperationPlansMap.toDomain(rawPreview);
            
            expect(result.id.toString()).not.toBe('Without ID just for preview');
            expect(result.id.toString()).toMatch(/^OPL-/); 
        });

        it('should filter out failed child plan mappings', () => {
            const rawWithBadItem = {
                domainId: 'TEST-1',
                targetDay: new Date().toISOString(),
                algorithm: 'daily',
                createdBy: 'user',
                plans: [
                    { vvnId: 'GOOD' }, 
                    { vvnId: '' }     
                ]
            };

            const result = OperationPlansMap.toDomain(rawWithBadItem);

            // Apenas o item válido deve ser carregado no Aggregate
            expect(result.plans.length).toBeLessThan(rawWithBadItem.plans.length);
        });
    });
});