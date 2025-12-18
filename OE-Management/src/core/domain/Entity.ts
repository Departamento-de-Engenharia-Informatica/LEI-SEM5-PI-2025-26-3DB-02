/**
 * Entidade base.
 *
 * Uma entidade tem identidade (ID) e igualdade baseada nesse ID,
 * não no conjunto de propriedades.
 */

import { UniqueEntityID } from './UniqueEntityID';

export abstract class Entity<TProps> {
    public readonly id: UniqueEntityID;
    protected readonly props: TProps;

    constructor(props: TProps, id?: UniqueEntityID) {
        this.id = id ?? new UniqueEntityID();
        this.props = props;
    }

    /**
     * Compara entidades por identidade.
     */
    equals(object?: Entity<TProps> | null): boolean {
        if (object === null || object === undefined) return false;
        if (object === this) return true;
        return this.id.equals(object.id);
    }
}

