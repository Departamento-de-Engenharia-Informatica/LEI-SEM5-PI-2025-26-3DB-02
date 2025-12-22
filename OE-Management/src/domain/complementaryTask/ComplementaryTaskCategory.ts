/**
 * ComplementaryTaskCategory Aggregate Root
 * * Defines a classification for tasks (e.g., Maintenance, Cleaning).
 * * Uses the category code as the unique entity identifier.
 */
import { AggregateRoot } from "../../core/domain/AggregateRoot";
import { UniqueEntityID } from "../../core/domain/UniqueEntityID";
import { Result } from "../../core/logic/Result";
import { CTCCode } from "./CTCCode";

interface ComplementaryTaskCategoryProps {
    name: string;
    description: string;
    duration?: number;
}

export class ComplementaryTaskCategory extends AggregateRoot<ComplementaryTaskCategoryProps> {
    get code(): CTCCode {
        return CTCCode.create(this.id.toString()).getValue();
    }

    get name(): string { return this.props.name; }
    get description(): string { return this.props.description; }
    get duration(): number | undefined { return this.props.duration; }

    private constructor(props: ComplementaryTaskCategoryProps, id?: UniqueEntityID) {
        super(props, id);
    }

    /**
     * Factory method to create a Category.
     * Ensures the name meets minimum length requirements.
     */
    public static create(props: ComplementaryTaskCategoryProps, code: CTCCode): Result<ComplementaryTaskCategory> {
        if (!props.name || props.name.length < 3) {
            return Result.fail<ComplementaryTaskCategory>("Category name is too short.");
        }

        return Result.ok<ComplementaryTaskCategory>(
            new ComplementaryTaskCategory(props, new UniqueEntityID(code.value))
        );
    }
}