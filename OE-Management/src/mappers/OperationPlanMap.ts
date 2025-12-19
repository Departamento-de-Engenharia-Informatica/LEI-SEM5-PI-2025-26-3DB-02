// Mapper entre Domain, Persistence e DTO.

import { OperationPlan } from '../domain/operationPlan/OperationPlan';
import { IOperationPlanDTO } from '../dto/IOperationPlanDTO';
import { OperationPlanMeta } from '../domain/operationPlan/OperationPlanMeta';
import { Result } from '../core/logic/Result';

export class OperationPlanMap {
    /**
     * Converte um documento de persistência para Domain.
     */
    public static toDomain(raw: any): Result<OperationPlan> {
        const planOrError = OperationPlan.create(raw.date, raw.plan, raw.meta?.algorithm ?? 'unknown');
        if (planOrError.isFailure) return Result.fail(planOrError.errorValue());

        const op = planOrError.getValue();

        // Ajusta meta com os dados persistidos, quando existirem.
        const algorithm = raw.meta?.algorithm ?? 'unknown';
        const generatedAt = raw.meta?.generatedAt ? new Date(raw.meta.generatedAt) : new Date();
        (op as any).props.meta = OperationPlanMeta.create(algorithm, generatedAt);

        // Ajusta id com o _id do Mongo, quando existir.
        if (raw._id) {
            (op as any)._id = raw._id;
        }

        return Result.ok(op);
    }

    /**
     * Converte Domain para formato de persistência.
     */
    public static toPersistence(op: OperationPlan): any {
        return {
            domainId: op.id.toString(),
            date: op.date,
            plan: op.plan,
            meta: {
                algorithm: op.meta.algorithm,
                generatedAt: op.meta.generatedAt,
            },
        };
    }

    /**
     * Converte Domain para DTO.
     */
    public static toDTO(op: OperationPlan): IOperationPlanDTO {
        return {
            id: op.id.toString(),
            date: op.date,
            algorithm: op.meta.algorithm,
            generatedAt: op.meta.generatedAt.toISOString(),
            plan: op.plan,
        };
    }
}

