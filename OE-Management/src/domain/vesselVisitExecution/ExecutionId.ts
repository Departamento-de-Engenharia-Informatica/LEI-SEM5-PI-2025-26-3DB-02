import { ValueObject } from "../../core/domain/ValueObject";
import { Guard } from "../../core/logic/Guard";
import { Result } from "../../core/logic/Result";

/**
 * Value Object representing the identifier of a Vessel Visit Execution.
 *
 * Design decision:
 * The ExecutionId is intentionally equal to the VVN identifier in order to keep
 * a direct, stable, and human traceable linkage between planning (VVN) and execution (VVE).
 */
interface ExecutionIdProps {
    /** Raw identifier value. */
    value: string;
}

/**
 * ExecutionId Value Object.
 * Wraps a non-null, non-undefined identifier string.
 */
export class ExecutionId extends ValueObject<ExecutionIdProps> {
    /**
     * Returns the raw identifier string.
     */
    get value(): string {
        return this.props.value;
    }

    private constructor(props: ExecutionIdProps) {
        super(props);
    }

    /**
     * Creates a new ExecutionId from a VVN id.
     *
     * Validation rules:
     * - vvnId must not be null or undefined
     *
     * @param vvnId Vessel Visit Notification identifier
     * @returns Result containing an ExecutionId on success, or an error message on failure
     */
    public static create(vvnId: string): Result<ExecutionId> {
        if (vvnId === null || vvnId === undefined) {
            return Result.fail<ExecutionId>("vvnId is null or undefined");
        }
        
        const strId = String(vvnId).trim();

        if (strId.length === 0) {
            return Result.fail<ExecutionId>("vvnId cannot be an empty string");
        }

        // The VVE id equals the VVN id to maintain direct linkage
        return Result.ok<ExecutionId>(new ExecutionId({ value: strId }));
    }
}
