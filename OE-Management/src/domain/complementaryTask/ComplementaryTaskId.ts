/**
 * ComplementaryTaskId
 *
 * Strongly typed identifier for the ComplementaryTask aggregate.
 * This entity wraps a UniqueEntityID to avoid passing raw identifiers
 * throughout the domain and application layers.
 *
 * Responsibilities:
 * - Provide a semantic identifier for ComplementaryTask
 * - Ensure consistent handling of task identity
 * - Improve type safety across the codebase
 *
 * Notes:
 * - Internally relies on UniqueEntityID
 * - Does not expose any additional domain behavior
 * - Used primarily for identity comparison and persistence mapping
 */

import { Entity } from "../../core/domain/Entity";
import { UniqueEntityID } from "../../core/domain/UniqueEntityID";

export class ComplementaryTaskId extends Entity<any> {

    private constructor(id?: UniqueEntityID) {
        super(null, id);
    }

    /**
     * Returns the underlying UniqueEntityID.
     */
    get id(): UniqueEntityID {
        return this._id;
    }

    /**
     * Factory method to create a ComplementaryTaskId.
     *
     * @param id Optional UniqueEntityID
     * @returns A new ComplementaryTaskId instance
     */
    public static create(id?: UniqueEntityID): ComplementaryTaskId {
        return new ComplementaryTaskId(id);
    }
}