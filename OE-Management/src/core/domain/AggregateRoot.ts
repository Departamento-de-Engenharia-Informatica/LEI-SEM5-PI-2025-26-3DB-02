/**
 * Aggregate Root.
 *
 * Um agregado é um conjunto de entidades e value objects
 * que é tratado como uma unidade consistente.
 *
 * Aqui guardamos eventos de domínio gerados pelo agregado.
 */

import { Entity } from './Entity';
import { UniqueEntityID } from './UniqueEntityID';
import { IDomainEvent } from './events/IDomainEvent';
import { DomainEvents } from './events/DomainEvents';

export abstract class AggregateRoot<TProps> extends Entity<TProps> {
    private domainEvents: IDomainEvent[] = [];

    constructor(props: TProps, id?: UniqueEntityID) {
        super(props, id);
    }

    /**
     * Retorna os eventos de domínio acumulados no agregado.
     */
    public getDomainEvents(): IDomainEvent[] {
        return this.domainEvents;
    }

    /**
     * Limpa os eventos acumulados.
     */
    public clearEvents(): void {
        this.domainEvents = [];
    }

    /**
     * Adiciona um evento e regista-o no gestor global.
     */
    protected addDomainEvent(event: IDomainEvent): void {
        this.domainEvents.push(event);
        DomainEvents.addEvent(this.id.toString(), event);
    }
}
