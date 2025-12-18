/**
 * Contrato de um evento de domínio.
 *
 * Um evento de domínio representa algo que aconteceu no domínio
 * e que pode interessar a outras partes do sistema.
 */
export interface IDomainEvent {
    /**
     * Momento em que o evento ocorreu.
     */
    dateTimeOccurred: Date;

    /**
     * Identificador da entidade ou agregado associado.
     */
    getAggregateId(): string;
}
