/**
 * ComplementaryTask Aggregate Root
 * * Represents a specific task performed during a vessel visit.
 * * Enforces business rules, such as ensuring the end time is not before the start time.
 */
import { AggregateRoot } from "../../core/domain/AggregateRoot";
import { UniqueEntityID } from "../../core/domain/UniqueEntityID";
import { Result } from "../../core/logic/Result";
import { TaskStatus } from "./TaskStatus";
import { ComplementaryTaskId } from "./ComplementaryTaskId";

interface ComplementaryTaskProps {
    category: ComplementaryTaskCategory;
    responsibleTeam: string;
    startTime: Date;
    endTime?: Date;
    status: TaskStatus;
    impactsOperations: boolean;
    vveId: string;
}

export class ComplementaryTask extends AggregateRoot<ComplementaryTaskProps> {
    get taskId(): ComplementaryTaskId { return ComplementaryTaskId.create(this.id); }
    get categoryName(): string { return this.props.category.name; }
    get status(): TaskStatus { return this.props.status; }
    get vveId(): string { return this.props.vveId; }
    get impactsOperations(): boolean { return this.props.impactsOperations; }
    get startTime(): Date { return this.props.startTime; }
    get endTime(): Date | undefined { return this.props.endTime; }
    get responsibleTeam(): string { return this.props.responsibleTeam; }

    private constructor(props: ComplementaryTaskProps, id?: UniqueEntityID) {
        super(props, id);
    }

    /**
     * Factory method to create a ComplementaryTask instance.
     * Validates that the chronological order of times is correct.
     */
    public static create(props: ComplementaryTaskProps, id?: ComplementaryTaskId): Result<ComplementaryTask> {
        if (props.endTime && props.endTime < props.startTime) {
            return Result.fail<ComplementaryTask>("End time cannot be before start time");
        }

        return Result.ok<ComplementaryTask>(
            new ComplementaryTask(props, id ? id.id : undefined)
        );
    }

    /**
     * Domain logic to transition a task to a completed state.
     */
    public complete(endTime: Date): void {
        this.props.status = TaskStatus.COMPLETED;
        this.props.endTime = endTime;
    }
}