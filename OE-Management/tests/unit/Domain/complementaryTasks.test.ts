import { ComplementaryTask } from '../../../src/domain/complementaryTask/ComplementaryTask';
import { TaskStatus } from '../../../src/domain/complementaryTask/TaskStatus';
import { UniqueEntityID } from '../../../src/core/domain/UniqueEntityID';

describe('ComplementaryTask Aggregate Root', () => {

    const getValidProps = () => ({
        category: {
            name: 'Hull Cleaning',
            code: { value: 'CLEAN-01' }
        } as any,
        responsibleTeam: 'Team Alpha',
        startTime: new Date('2025-12-27T10:00:00Z'),
        endTime: new Date('2025-12-27T12:00:00Z'),
        status: TaskStatus.ONGOING,
        impactsOperations: true,
        vveId: 'VVE-123'
    });

    describe('create() Factory Method', () => {

        it('should create a valid task when all props are correct', () => {
            const props = getValidProps();
            const result = ComplementaryTask.create(props);

            if (result.isFailure) {
                console.error("Debug Error:", result.error);
            }

            expect(result.isSuccess).toBe(true);
            const task = result.getValue();
            expect(task.responsibleTeam).toBe('Team Alpha');
            expect(task.status).toBe(TaskStatus.ONGOING);
            expect(task.id).toBeDefined();
        });

        it('should fail if category is missing', () => {
            const props = getValidProps();
            props.category = null as any;

            const result = ComplementaryTask.create(props);

            expect(result.isFailure).toBe(true);
            expect(result.error).toBe("Task category is required.");
        });

        it('should fail if status is invalid', () => {
            const props = getValidProps();
            props.status = 'NOT_A_VALID_STATUS';

            const result = ComplementaryTask.create(props);

            expect(result.isFailure).toBe(true);
            expect(result.error).toContain("Invalid status");
        });

        it('should fail if endTime is before startTime', () => {
            const props = getValidProps();
            props.startTime = new Date('2025-12-27T15:00:00Z');
            props.endTime = new Date('2025-12-27T10:00:00Z');

            const result = ComplementaryTask.create(props);

            expect(result.isFailure).toBe(true);
            expect(result.error).toBe("End time cannot be before start time");
        });
    });

    describe('update() Domain Method', () => {

        it('should successfully update the responsible team and preserve other props', () => {
            const task = ComplementaryTask.create(getValidProps()).getValue();

            const result = task.update({
                responsibleTeam: 'Team Beta'
            });

            expect(result.isSuccess).toBe(true);
            expect(task.responsibleTeam).toBe('Team Beta');
            expect(task.status).toBe(TaskStatus.ONGOING);
        });

        it('should fail update if the new endTime violates temporal consistency', () => {
            const task = ComplementaryTask.create(getValidProps()).getValue();
            const result = task.update({
                endTime: new Date('2025-12-27T09:00:00Z')
            });

            expect(result.isFailure).toBe(true);
            expect(result.error).toBe("End time cannot be before start time");
        });
    });

    describe('complete() Lifecycle Method', () => {

        it('should transition status to COMPLETED and set the final endTime', () => {
            const task = ComplementaryTask.create(getValidProps()).getValue();
            const completionTime = new Date('2025-12-27T13:00:00Z');

            task.complete(completionTime);

            expect(task.status).toBe(TaskStatus.COMPLETED);
            expect(task.endTime).toEqual(completionTime);
        });
    });
});