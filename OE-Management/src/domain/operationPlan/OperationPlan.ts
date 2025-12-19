// Agregado OperationPlan.
// Guarda o plano diário devolvido pelo Planning, mais metadados de geração.

import { AggregateRoot } from '../../core/domain/AggregateRoot';
import { UniqueEntityID } from '../../core/domain/UniqueEntityID';
import { Result } from '../../core/logic/Result';
import { OperationPlanId } from './OperationPlanId';
import { OperationPlanMeta } from './OperationPlanMeta';
import { DailyPlanDto } from '../../dataschema/operationPlanDto';

interface OperationPlanProps {
    date: string;
    plan: DailyPlanDto;
    meta: OperationPlanMeta;
}

export class OperationPlan extends AggregateRoot<OperationPlanProps> {
    get id(): OperationPlanId {
        return new OperationPlanId(this._id);
    }

    get date(): string {
        return this.props.date;
    }

    get plan(): DailyPlanDto {
        return this.props.plan;
    }

    get meta(): OperationPlanMeta {
        return this.props.meta;
    }

    private constructor(props: OperationPlanProps, id?: UniqueEntityID) {
        super(props, id);
    }

    /**
     * Cria um OperationPlan a partir do plano devolvido pelo Planning.
     */
    public static create(date: string, plan: DailyPlanDto, algorithm: string): Result<OperationPlan> {
        if (!date || date.trim().length === 0) {
            return Result.fail<OperationPlan>('date inválida.');
        }

        if (!plan) {
            return Result.fail<OperationPlan>('plan inválido.');
        }

        const meta = OperationPlanMeta.create(algorithm);

        return Result.ok<OperationPlan>(
            new OperationPlan(
                {
                    date,
                    plan,
                    meta,
                },
                new UniqueEntityID()
            )
        );
    }
}

