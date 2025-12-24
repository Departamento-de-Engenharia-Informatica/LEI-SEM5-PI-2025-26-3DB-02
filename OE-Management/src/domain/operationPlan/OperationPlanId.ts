import { UniqueEntityID } from "../../core/domain/UniqueEntityID";
import { ValueObject } from "../../core/domain/ValueObject";

/**
 * Value Object representing the unique identifier for an individual Operation Plan (Vessel Schedule).
 * It enforces a custom 'PN-' prefix for new identifiers.
 */
export class OperationPlanId extends ValueObject<any> {

    get value(): string {
        return this.props.value;
    }

    private constructor (value: string) {
        super({ value: value });
    }

    /**
     * Creates an OperationPlanId instance.
     * If the provided ID is missing or is a standard long UUID, it generates a shortened
     * custom ID prefixed with 'PN-'.
     * * @param id - The raw ID string or UniqueEntityID object.
     * @returns A new instance of OperationPlanId.
     */
    public static create (id?: string | UniqueEntityID): OperationPlanId {
        // If no ID is provided or the ID is a long UUID string (length > 20),
        // generate a new custom ID with the 'PN-' prefix.
        if (!id || (typeof id === 'string' && id.length > 20)) {
            const shortUuid = new UniqueEntityID().toString().substring(0, 6).toUpperCase();
            const customId = `PN-${shortUuid}`;
            return new OperationPlanId(customId);
        }

        const finalId = id instanceof UniqueEntityID ? id.toString() : id;
        return new OperationPlanId(finalId);
    }
}