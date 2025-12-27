/**
 * ComplementaryTaskCategory Aggregate Root
 *
 * Represents a classification of complementary tasks, such as Maintenance
 * or Cleaning. Each category defines common characteristics that apply to
 * all tasks of that type, including a human-readable name, a description,
 * and an optional default duration.
 *
 * Identity:
 * - The category is uniquely identified by a CTCCode
 * - The code is stored as the aggregate’s UniqueEntityID
 *
 * Responsibilities:
 * - Enforce domain rules related to task category creation
 * - Provide a stable classification used by ComplementaryTask aggregates
 * - Act as the source of truth for task duration defaults
 *
 * Invariants:
 * - Category name must be defined and have at least 3 characters
 * - Category code must be a valid CTCCode value object
 *
 * Notes:
 * - Categories are typically seeded during bootstrap
 * - Categories are immutable in practice once created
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

    /**
     * Returns the category code as a CTCCode value object.
     * The code is derived from the aggregate identifier.
     */
    get code(): CTCCode {
        return CTCCode.create(this.id.toString()).getValue();
    }

    /**
     * Human-readable category name.
     */
    get name(): string {
        return this.props.name;
    }

    /**
     * Descriptive text explaining the category purpose.
     */
    get description(): string {
        return this.props.description;
    }

    /**
     * Default duration for tasks of this category, in minutes.
     * May be undefined if the category does not enforce a duration.
     */
    get duration(): number | undefined {
        return this.props.duration;
    }

    private constructor(props: ComplementaryTaskCategoryProps, id?: UniqueEntityID) {
        super(props, id);
    }

    /**
     * Factory method to create a new ComplementaryTaskCategory.
     *
     * Validates the category properties and associates the provided
     * CTCCode as the aggregate identifier.
     *
     * @param props Category attributes (name, description, duration)
     * @param code Category code value object
     * @returns Result.ok with ComplementaryTaskCategory if valid,
     *          Result.fail otherwise
     */
    public static create(
        props: ComplementaryTaskCategoryProps,
        code: CTCCode
    ): Result<ComplementaryTaskCategory> {
        if (props.duration <= 0) {
            return Result.fail<ComplementaryTaskCategory>("Duration must be a positive number.");
        }
        
        if (!props.name || props.name.length < 3) {
            return Result.fail<ComplementaryTaskCategory>(
                "Category name is too short."
            );
        }

        return Result.ok<ComplementaryTaskCategory>(
            new ComplementaryTaskCategory(
                props,
                new UniqueEntityID(code.value)
            )
        );
    }
}