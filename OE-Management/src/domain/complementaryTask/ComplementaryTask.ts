/**
 * ComplementaryTask Aggregate Root
 *
 * Represents a concrete complementary task executed during a Vessel Visit Event.
 * This aggregate encapsulates all business rules related to the lifecycle,
 * scheduling, and operational impact of a complementary task.
 *
 * Responsibilities:
 * - Represent a single complementary task with strong consistency guarantees
 * - Enforce domain invariants related to time, status, and updates
 * - Provide controlled mutation through explicit domain methods
 *
 * Identity:
 * - Each task is uniquely identified by a ComplementaryTaskId
 *
 * Invariants:
 * - endTime, when defined, must not be earlier than startTime
 * - Updates must preserve chronological consistency
 *
 * Notes:
 * - Creation and update validations are split between the domain and service layer
 * - Scheduling conflicts and cross-aggregate rules are handled in the service
 */

import {AggregateRoot} from "../../core/domain/AggregateRoot";
import {UniqueEntityID} from "../../core/domain/UniqueEntityID";
import {Result} from "../../core/logic/Result";
import {TaskStatus} from "./TaskStatus";
import {ComplementaryTaskId} from "./ComplementaryTaskId";
import {ComplementaryTaskCategory} from "./ComplementaryTaskCategory";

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

    /**
     * Strongly typed identifier of the task.
     */
    get taskId(): ComplementaryTaskId {
        return ComplementaryTaskId.create(this.id);
    }

    /**
     * Name of the associated task category.
     */
    get categoryName(): string {
        return this.props.category.name;
    }

    /**
     * Current lifecycle status of the task.
     */
    get status(): TaskStatus {
        return this.props.status;
    }

    /**
     * Vessel Visit Event identifier associated with this task.
     */
    get vveId(): string {
        return this.props.vveId;
    }

    /**
     * Indicates whether this task impacts vessel operations.
     */
    get impactsOperations(): boolean {
        return this.props.impactsOperations;
    }

    /**
     * Scheduled start time of the task.
     */
    get startTime(): Date {
        return this.props.startTime;
    }

    /**
     * Scheduled or actual end time of the task, if defined.
     */
    get endTime(): Date | undefined {
        return this.props.endTime;
    }

    /**
     * Team responsible for executing the task.
     */
    get responsibleTeam(): string {
        return this.props.responsibleTeam;
    }

    private constructor(props: ComplementaryTaskProps, id?: UniqueEntityID) {
        super(props, id);
    }

    /**
     * Factory method to create a new ComplementaryTask.
     *
     * Validates basic temporal consistency rules and returns
     * a Result wrapping the created aggregate.
     *
     * @param props Task properties
     * @param id Optional existing identifier (used when rehydrating or updating)
     * @returns Result containing the ComplementaryTask or an error
     */
    public static create(
        props: ComplementaryTaskProps,
        id?: UniqueEntityID
    ): Result<ComplementaryTask> {
        const customIdValue = ComplementaryTaskId.create(id).value;
        const finalId = new UniqueEntityID(customIdValue);
        if (!props.category) {
            return Result.fail<ComplementaryTask>("Task category is required.");
        }
        
        const validStatuses = Object.values(TaskStatus);
        if (!validStatuses.includes(props.status)) {
            return Result.fail<ComplementaryTask>(`Invalid status: ${props.status}`);
        }

        if (props.endTime && props.endTime < props.startTime) {
            return Result.fail<ComplementaryTask>(
                "End time cannot be before start time"
            );
        }

        return Result.ok<ComplementaryTask>(
            new ComplementaryTask(props, finalId)
        );
    }

    /**
     * Updates mutable properties of the task.
     *
     * Only provided fields are updated. Temporal consistency
     * is revalidated before applying changes.
     *
     * @param props Partial set of properties to update
     * @returns Result.ok if update is valid, Result.fail otherwise
     */
    public update(
        props: Partial<ComplementaryTaskProps>
    ): Result<void> {

        const nextStart = props.startTime ?? this.props.startTime;
        const nextEnd = props.endTime ?? this.props.endTime;

        if (nextEnd && nextEnd < nextStart) {
            return Result.fail<void>(
                "End time cannot be before start time"
            );
        }

        if (props.category) this.props.category = props.category;
        if (props.responsibleTeam) this.props.responsibleTeam = props.responsibleTeam;
        if (props.startTime) this.props.startTime = props.startTime;
        if (props.endTime !== undefined) this.props.endTime = props.endTime;
        if (props.status) this.props.status = props.status;
        if (props.impactsOperations !== undefined) this.props.impactsOperations = props.impactsOperations;
        if (props.vveId) this.props.vveId = props.vveId;

        return Result.ok<void>();
    }

    /**
     * Marks the task as completed and sets its end time.
     *
     * This method encapsulates the domain transition
     * to the COMPLETED state.
     *
     * @param endTime Completion timestamp
     */
    public complete(endTime: Date): void {
        this.props.status = TaskStatus.COMPLETED;
        this.props.endTime = endTime;
    }
}