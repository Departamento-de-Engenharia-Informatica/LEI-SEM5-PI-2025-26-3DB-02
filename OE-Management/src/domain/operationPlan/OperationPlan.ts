/**
 * Entidade de domínio OperationPlan.
 * Representa um plano operacional diário no OEM.
 *
 * Nesta fase é apenas conceptual, sem persistência.
 */
export class OperationPlan {
    constructor(
        public readonly date: string,
        public readonly algorithm: string
    ) {}
}
