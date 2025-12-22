/**
 * Identificador único de entidade.
 * Usa string e permite gerar um ID quando necessário.
 */

import { randomUUID } from 'crypto';

export class UniqueEntityID {
    private readonly value: string;

    /**
     * Cria um ID único.
     * Se não for fornecido, gera um UUID.
     */
    constructor(id?: string) {
        this.value = id ?? randomUUID();
    }

    /**
     * Retorna o ID como string.
     */
    toString(): string {
        return this.value;
    }

    /**
     * Retorna o ID como valor.
     */
    toValue(): string { return this.value; }
    
    /**
     * Compara com outro UniqueEntityID.
     */
    equals(other?: UniqueEntityID | null): boolean {
        if (!other) return false;
        return other.value === this.value;
    }
}
