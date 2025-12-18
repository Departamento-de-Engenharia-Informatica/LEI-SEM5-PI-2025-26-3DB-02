/**
 * Gestor simples de eventos de domínio.
 *
 * Responsabilidades:
 *  - Guardar eventos gerados durante a execução
 *  - Permitir registar handlers para tipos de eventos
 *  - Despachar eventos acumulados
 *
 * Nota:
 *  - Esta implementação é mínima.
 */

import { IDomainEvent } from './IDomainEvent';

type DomainEventCallback = (event: IDomainEvent) => void;

export class DomainEvents {
    private static handlersMap: Record<string, DomainEventCallback[]> = {};
    private static markedAggregates: Set<string> = new Set();
    private static events: IDomainEvent[] = [];

    /**
     * Regista um handler para um tipo de evento.
     *
     * @param eventName Nome do evento (normalmente o nome da classe do evento).
     * @param callback Função a executar quando o evento for despachado.
     */
    public static register(eventName: string, callback: DomainEventCallback): void {
        const handlers = DomainEvents.handlersMap[eventName] ?? [];
        handlers.push(callback);
        DomainEvents.handlersMap[eventName] = handlers;
    }

    /**
     * Adiciona um evento à fila global.
     *
     * @param aggregateId Identificador do agregado que gerou o evento.
     * @param event Evento de domínio.
     */
    public static addEvent(aggregateId: string, event: IDomainEvent): void {
        DomainEvents.markedAggregates.add(aggregateId);
        DomainEvents.events.push(event);
    }

    /**
     * Despacha todos os eventos acumulados.
     * Depois de despachar, limpa a fila.
     */
    public static dispatchEvents(): void {
        const events = [...DomainEvents.events];
        DomainEvents.events = [];
        DomainEvents.markedAggregates.clear();

        for (const event of events) {
            const eventName = event.constructor.name;
            const handlers = DomainEvents.handlersMap[eventName] ?? [];
            for (const handler of handlers) {
                handler(event);
            }
        }
    }
}
