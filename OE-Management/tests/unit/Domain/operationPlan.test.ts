import { OperationPlan } from '../../../src/domain/operationPlan/OperationPlan';
import { OperationPlanStatus } from '../../../src/domain/operationPlan/OperationPlanStatus';
import { UniqueEntityID } from '../../../src/core/domain/UniqueEntityID';

describe('OperationPlan Entity', () => {

    const createValidProps = () => ({
        sequentialId: 1,
        vvnId: 'VVN-2025-001',
        vesselId: 'VES-ALPHA',
        dockId: 'DOCK-1',
        craneId: 'CRANE-01',
        storageId: 'ST-01',
        staffIds: ['S1'],
        startHour: 10,
        endHour: 14,
        arrivalHour: 8,
        desiredDepartureHour: 20,
        delayMinutes: 0,
        status: OperationPlanStatus.SCHEDULED
    });

    describe('create', () => {
        it('should successfully create a valid OperationPlan with PN- prefix', () => {
            const props = createValidProps();
            const plan = OperationPlan.create(props);

            expect(plan).not.toBeNull();
            expect(plan.vvnId).toBe('VVN-2025-001');
            expect(plan.id.toString()).toMatch(/^PN-/);
        });

        it('should return null if vvnId is empty', () => {
            const props = createValidProps();
            props.vvnId = '';

            const plan = OperationPlan.create(props);

            expect(plan).toBeNull();
        });

        it('should return null if vesselId is missing', () => {
            const props = createValidProps();
            props.vesselId = '  '; // Testando trim()

            const plan = OperationPlan.create(props);

            expect(plan).toBeNull();
        });

        it('should return null if startHour is negative', () => {
            const props = createValidProps();
            props.startHour = -1;

            const plan = OperationPlan.create(props);

            expect(plan).toBeNull();
        });

        it('should return null if endHour is before startHour', () => {
            const props = createValidProps();
            props.startHour = 15;
            props.endHour = 10;

            const plan = OperationPlan.create(props);

            expect(plan).toBeNull();
        });

        it('should preserve an existing valid custom ID', () => {
            const props = createValidProps();
            const existingId = new UniqueEntityID('PN-TEST-99');

            const plan = OperationPlan.create(props, existingId);

            expect(plan.id.toString()).toBe('PN-TEST-99');
        });
    });

    describe('getters', () => {
        it('should correctly expose properties through getters', () => {
            const props = createValidProps();
            const plan = OperationPlan.create(props);

            expect(plan.sequentialId).toBe(1);
            expect(plan.dockId).toBe('DOCK-1');
            expect(plan.status).toBe(OperationPlanStatus.SCHEDULED);
            expect(plan.delay).toBe(0);
        });
    });
});