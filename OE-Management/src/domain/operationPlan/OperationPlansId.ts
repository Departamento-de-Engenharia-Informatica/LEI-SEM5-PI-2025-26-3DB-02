import { UniqueEntityID } from "../../core/domain/UniqueEntityID";
import { ValueObject } from "../../core/domain/ValueObject";

/**
 * Value Object representing the unique identifier for an Operation Plans aggregate.
 * It enforces a custom 'OPL-' prefix for newly generated identifiers.
 */
export class OperationPlansId extends ValueObject<any> {
  get value(): string {
    return this.props.value;
  }

  private constructor (value: string) {
    super({ value: value });
  }

  /**
   * Creates an instance of OperationPlansId.
   * If no ID is provided, it generates a custom format: OPL- followed by 8 random characters.
   * * @param id - Optional existing string ID or UniqueEntityID object.
   * @returns A new instance of OperationPlansId.
   */
  public static create (id?: string | UniqueEntityID): OperationPlansId {
    // If no ID is provided, create a custom format: OPL- + 8 uppercase random characters
    if (!id) {
      const randomPart = new UniqueEntityID().toString().substring(0, 8).toUpperCase();
      const customId = `OPL-${randomPart}`;
      return new OperationPlansId(customId);
    }

    // If an ID is provided (e.g., from the database), use that value converted to a string
    const finalId = id instanceof UniqueEntityID ? id.toString() : id;
    return new OperationPlansId(finalId);
  }

  /**
   * Returns the string representation of the identifier.
   */
  public toString(): string {
    return String(this.props.value);
  }
}