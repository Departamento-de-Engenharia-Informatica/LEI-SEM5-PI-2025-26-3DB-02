/**
 * CTCCode Value Object
 * * Represents the specialized code for a task category.
 * * Immutable and validated upon creation.
 */
import { ValueObject } from "../../core/domain/ValueObject";
import { Result } from "../../core/logic/Result";

interface CTCCodeProps { value: string; }

export class CTCCode extends ValueObject<CTCCodeProps> {
    get value(): string { return this.props.value; }

    private constructor(props: CTCCodeProps) { super(props); }

    public static create(code: string): Result<CTCCode> {
        if (!code || code.length < 2) return Result.fail<CTCCode>("Invalid Category Code");
        return Result.ok<CTCCode>(new CTCCode({ value: code }));
    }
}