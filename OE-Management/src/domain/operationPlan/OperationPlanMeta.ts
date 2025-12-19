// Value Object com metadados do OperationPlan.

import { ValueObject } from '../../core/domain/ValueObject';

interface OperationPlanMetaProps {
    algorithm: string;
    generatedAt: Date;
}

export class OperationPlanMeta extends ValueObject<OperationPlanMetaProps> {
    get algorithm(): string {
        return this.props.algorithm;
    }

    get generatedAt(): Date {
        return this.props.generatedAt;
    }

    private constructor(props: OperationPlanMetaProps) {
        super(props);
    }

    /**
     * Cria metadados de um OperationPlan.
     */
    public static create(algorithm: string, generatedAt?: Date): OperationPlanMeta {
        return new OperationPlanMeta({
            algorithm,
            generatedAt: generatedAt ?? new Date(),
        });
    }
}

