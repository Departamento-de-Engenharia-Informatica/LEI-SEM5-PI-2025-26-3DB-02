import { Entity } from "../../core/domain/Entity";
import { UniqueEntityID } from "../../core/domain/UniqueEntityID";
import { ValueObject } from "../../core/domain/ValueObject";

/**
 * Value Object representing a unique identifier for a Complementary Task.
 * It automatically formats new IDs with a 'CT-' prefix.
 */
export class ComplementaryTaskId extends ValueObject<any> {

    get value(): string {
        return this.props.value;
    }

    private constructor(value: string) {
        super({ value: value });
    }

    /**
     * Creates a new ComplementaryTaskId.
     * If no ID is provided or a long GUID is detected, it generates a custom short ID with a 'CT-' prefix.
     * * @param id - Existing ID or UniqueEntityID object.
     * @returns A new instance of ComplementaryTaskId.
     */
    public static create(id?: string | UniqueEntityID): ComplementaryTaskId {
        // If no ID is provided or if it's a long raw UUID string, generate a new one with 'CT-' prefix
        if (!id || (typeof id === 'string' && id.length > 20)) {
            const shortUuid = new UniqueEntityID().toString().substring(0, 8).toUpperCase();
            return new ComplementaryTaskId(`CT-${shortUuid}`);
        }

        const finalId = id instanceof UniqueEntityID ? id.toString() : id;
        return new ComplementaryTaskId(finalId);
    }

    /**
     * Returns the string representation of the Task ID.
     */
    public toString(): string {
        return String(this.props.value);
    }
}