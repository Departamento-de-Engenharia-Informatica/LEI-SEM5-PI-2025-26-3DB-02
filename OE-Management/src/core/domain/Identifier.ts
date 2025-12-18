/**
 * Classe base para identificadores de entidades.
 * Serve para encapsular IDs e garantir consistência.
 */
export abstract class Identifier<T> {
    constructor(protected readonly value: T) {}

    /**
     * Compara dois identificadores.
     */
    equals(id?: Identifier<T> | null): boolean {
        if (id === null || id === undefined) return false;
        if (id.value === null || id.value === undefined) return false;
        return id.value === this.value;
    }

    /**
     * Retorna o valor interno do ID.
     */
    toValue(): T {
        return this.value;
    }
}
