/**
 * Identificador único de OperationPlan.
 * Preparado para futura persistência.
 */
export class OperationPlanId {
    constructor(private readonly value: string) {}

    toString(): string {
        return this.value;
    }
}
