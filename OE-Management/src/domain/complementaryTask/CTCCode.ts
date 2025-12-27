/**
 * CTCCode Value Object
 *
 * Represents the business identifier of a Complementary Task Category.
 * This value object encapsulates the category code and guarantees that
 * it is immutable and always valid according to domain rules.
 *
 * Responsibilities:
 * - Enforce validation rules for category codes
 * - Provide a strongly typed representation instead of raw strings
 * - Protect domain invariants by validating on creation
 *
 * Invariants:
 * - Code must be defined
 * - Code must have a minimum length of 5 characters
 *
 * Usage:
 * - Used as the identity of ComplementaryTaskCategory
 * - Persisted as `domainId` in the database
 */

import { ValueObject } from "../../core/domain/ValueObject";
import { Result } from "../../core/logic/Result";

interface CTCCodeProps {
    value: string;
}

export class CTCCode extends ValueObject<CTCCodeProps> {

    /**
     * Returns the raw string value of the category code.
     */
    get value(): string {
        return this.props.value;
    }

    private constructor(props: CTCCodeProps) {
        super(props);
    }

    /**
     * Factory method to create a new CTCCode.
     *
     * Validates the provided code before instantiating the value object.
     *
     * @param code Raw category code
     * @returns Result.ok with CTCCode if valid, Result.fail otherwise
     */
    public static create(code: string): Result<CTCCode> {
        if (!code || code.length === 0) {
            return Result.fail<CTCCode>("Category code must be defined.");
        }
        
        if (code.length < 5) {
            return Result.fail<CTCCode>("Category code must have a minimum length of 5 characters.");
        }

        return Result.ok<CTCCode>(
            new CTCCode({ value: code })
        );
    }
}
