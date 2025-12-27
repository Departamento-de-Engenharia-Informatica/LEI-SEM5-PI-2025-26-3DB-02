import { OperationPlans } from '../../../src/domain/operationPlan/OperationPlans';
import { OperationPlan } from '../../../src/domain/operationPlan/OperationPlan';
import { UniqueEntityID } from '../../../src/core/domain/UniqueEntityID';
import { OperationPlanStatus } from '../../../src/domain/operationPlan/OperationPlanStatus';

describe('OperationPlans Aggregate Root', () => {

    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 1);

    const createMockPlanItem = (vvn: string, craneId: string, start: number, end: number) => {
        const item = OperationPlan.create({
            sequentialId: `SEQ-${vvn}`,
            vvnId: vvn,
            vesselId: `VESSEL-${vvn}`,
            dockId: 'DOCK-1',
            craneId: craneId,
            storageId: 'ST-1',
            staffIds: ['S1'],
            startHour: start,
            endHour: end,
            arrivalHour: start - 1,
            desiredDepartureHour: end + 1,
            status: OperationPlanStatus.SCHEDULED
        });

        if (!item) {
            throw new Error(`Falha ao criar MockPlanItem para VVN: ${vvn}. Verifique as validações do domínio.`);
        }

        return item;
    };

    describe('create', () => {
        it('should successfully create an OperationPlans aggregate', () => {
            const planItem = createMockPlanItem('VVN-001', 'CRANE-01', 10, 12);

            const result = OperationPlans.create({
                targetDay: futureDate,
                algorithm: 'daily',
                totalDelayMinutes: 0,
                plans: [planItem],
                warnings: []
            }, 'planner@port.com');

            expect(result.isSuccess).toBe(true);
            const aggregate = result.getValue();

            expect(aggregate.algorithm).toBe('daily');
            expect(aggregate.props.scheduledVessels).toBe(1);
            expect(aggregate.vvnIds).toContain('VVN-001');
            expect(aggregate.id.toString()).toMatch(/^OPL-/);
        });

        it('should fail if the algorithm is not allowed', () => {
            const result = OperationPlans.create({
                targetDay: futureDate,
                algorithm: 'invalid-algo',
                totalDelayMinutes: 0,
                plans: [],
                warnings: []
            }, 'planner@port.com');

            expect(result.isFailure).toBe(true);
            expect(result.error).toContain("Invalid algorithm 'invalid-algo'");
        });

        it('should fail if the plan date is in the past', () => {
            const pastDate = new Date();
            pastDate.setDate(pastDate.getDate() - 5);

            const result = OperationPlans.create({
                targetDay: pastDate,
                algorithm: 'daily',
                totalDelayMinutes: 0,
                plans: [],
                warnings: []
            }, 'planner@port.com');

            expect(result.isFailure).toBe(true);
            expect(result.error).toBe("Plan date must be today or a future date.");
        });

        it('should fail if there is a crane resource conflict (overlap)', () => {
            const planA = createMockPlanItem('VVN-A', 'CRANE-01', 10, 14);
            const planB = createMockPlanItem('VVN-B', 'CRANE-01', 13, 16);

            const result = OperationPlans.create({
                targetDay: futureDate,
                algorithm: 'heuristics',
                totalDelayMinutes: 0,
                plans: [planA, planB],
                warnings: []
            }, 'planner@port.com');

            expect(result.isFailure).toBe(true);
            expect(result.error).toContain("Resource Conflict: The same crane cannot be assigned to two vessels simultaneously.");
        });

        it('should allow same crane for different vessels if times do not overlap', () => {
            const planA = createMockPlanItem('VVN-A', 'CRANE-01', 8, 12);
            const planB = createMockPlanItem('VVN-B', 'CRANE-01', 12, 16);

            const result = OperationPlans.create({
                targetDay: futureDate,
                algorithm: 'generic',
                totalDelayMinutes: 0,
                plans: [planA, planB],
                warnings: []
            }, 'planner@port.com');

            expect(result.isSuccess).toBe(true);
        });

        it('should correctly extract unique VVN IDs and filter empty ones', () => {
            const plan1 = createMockPlanItem('VVN-1', 'C1', 8, 10);
            const plan2 = createMockPlanItem('VVN-1', 'C2', 12, 14);

            const result = OperationPlans.create({
                targetDay: futureDate,
                algorithm: 'daily',
                totalDelayMinutes: 0,
                plans: [plan1, plan2],
                warnings: []
            }, 'admin@port.com');

            const aggregate = result.getValue();
            expect(aggregate.vvnIds).toHaveLength(1);
            expect(aggregate.vvnIds).toContain('VVN-1');
        });
    });
});