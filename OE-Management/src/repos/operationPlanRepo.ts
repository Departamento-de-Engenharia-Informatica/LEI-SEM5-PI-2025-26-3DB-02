// Repositório Mongo (Mongoose) para Operation Plans.

import { IOperationPlanRepo } from '../../services/IRepos/IOperationPlanRepo';
import { OperationPlan } from '../../domain/operationPlan/OperationPlan';
import { OperationPlanId } from '../../domain/operationPlan/OperationPlanId';
import OperationPlanModel from '../schemas/OperationPlanSchema';
import { OperationPlanMap } from '../../mappers/OperationPlanMap';

export class OperationPlanRepo implements IOperationPlanRepo {
    /**
     * Guarda um OperationPlan no MongoDB.
     */
    async save(op: OperationPlan): Promise<OperationPlan> {
        const raw = OperationPlanMap.toPersistence(op);

        const existing = await OperationPlanModel.findOne({ domainId: raw.domainId }).exec();
        if (existing) {
            existing.set(raw);
            await existing.save();
            const dom = OperationPlanMap.toDomain(existing).getValue();
            return dom;
        }

        const created = await OperationPlanModel.create(raw);
        return OperationPlanMap.toDomain(created).getValue();
    }

    /**
     * Procura por id (domainId).
     */
    async findById(id: OperationPlanId | string): Promise<OperationPlan | null> {
        const domainId = typeof id === 'string' ? id : id.toString();
        const doc = await OperationPlanModel.findOne({ domainId }).exec();
        if (!doc) return null;
        return OperationPlanMap.toDomain(doc).getValue();
    }

    /**
     * Lista todos os Operation Plans persistidos.
     */
    async findAll(): Promise<OperationPlan[]> {
        const docs = await OperationPlanModel.find({}).sort({ createdAt: -1 }).exec();
        return docs.map(d => OperationPlanMap.toDomain(d).getValue());
    }
}
