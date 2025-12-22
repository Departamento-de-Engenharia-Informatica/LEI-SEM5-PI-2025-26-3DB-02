/**
 * ComplementaryTaskId
 * * A specialized Entity used to strongly type the ID of a ComplementaryTask.
 */
import { Entity } from "../../core/domain/Entity";
import { UniqueEntityID } from "../../core/domain/UniqueEntityID";

export class ComplementaryTaskId extends Entity<any> {
    private constructor (id?: UniqueEntityID) { super(null, id); }

    get id (): UniqueEntityID { return this._id; }

    public static create (id?: UniqueEntityID): ComplementaryTaskId {
        return new ComplementaryTaskId(id);
    }
}