import { Service, Inject } from 'typedi';
import mongoose from 'mongoose';
import { Model, Document } from 'mongoose';
import { IOperationPlansRepo } from './IRepos/IOperationPlansRepo';
import { OperationPlans } from '../domain/operationPlan/OperationPlans';
import { OperationPlansId } from '../domain/operationPlan/OperationPlansId';
import { OperationPlanMap } from '../mappers/OperationPlanMap';
import { OperationPlansMap } from '../mappers/OperationPlansMap';
import { IOperationPlansPersistence } from '../dataschema/IOperationPlansPersistence';
import config from '../config';

/**
 * Mongoose implementation of the IOperationPlansRepo.
 * Manages the persistence of OperationPlans and their associated child items.
 */
@Service({ name: config.repos.operationPlans.name })
export default class OperationPlansRepo implements IOperationPlansRepo {
    constructor(
        @Inject('operationPlansSchema')
        private operationPlansSchema: Model<IOperationPlansPersistence & Document>
    ) {}

    /**
     * Checks if an OperationPlans aggregate already exists in the database.
     */
    public async exists(operationPlans: OperationPlans): Promise<boolean> {
        const idX = operationPlans.id instanceof OperationPlansId
            ? (<OperationPlansId>operationPlans.id).id.toValue()
            : operationPlans.id;

        const res = await this.operationPlansSchema.findOne({ domainId: idX });
        return !!res;
    }

    /**
     * Saves or updates the OperationPlans Aggregate.
     * Uses an upsert logic for the master record and replaces child items to ensure consistency.
     */
    public async save(operationPlans: OperationPlans): Promise<OperationPlans> {
        const domainIdStr = operationPlans.id.toString();
        const persistenceData = OperationPlansMap.toPersistence(operationPlans);

        // 1. Update or Insert the Master Plan record
        await this.operationPlansSchema.findOneAndUpdate(
            { domainId: domainIdStr },
            persistenceData,
            { upsert: true }
        );

        try {
            const itemModel = mongoose.model('OperationPlanItems');

            // 2. Remove existing child items to prevent duplicates or orphaned records
            await itemModel.deleteMany({ parentOperationPlanId: domainIdStr });

            // 3. Prepare and insert the new collection of vessel plans
            const itemsToSave = operationPlans.plans.map(plan => {
                const persistence = OperationPlanMap.toPersistence(plan);
                return {
                    ...persistence,
                    parentOperationPlanId: domainIdStr
                };
            });

            await itemModel.insertMany(itemsToSave);
        } catch (err) {
            throw err;
        }

        return operationPlans;
    }

    /**
     * Retrieves an aggregate by its domain identifier.
     */
    public async findById(id: OperationPlansId | string): Promise<OperationPlans | null> {
        const domainId = id instanceof OperationPlansId ? id.id.toValue() : id;
        const record = await this.operationPlansSchema.findOne({ domainId });

        return record ? OperationPlansMap.toDomain(record) : null;
    }

    /**
     * Searches for a plan by an exact date by querying the range from 00:00 to 23:59.
     */
    public async findByDate(date: Date): Promise<OperationPlans | null> {
        const start = new Date(date);
        start.setHours(0, 0, 0, 0);
        const end = new Date(date);
        end.setHours(23, 59, 59, 999);

        const record = await this.operationPlansSchema.findOne({
            targetDay: { $gte: start, $lte: end }
        });

        return record ? OperationPlansMap.toDomain(record) : null;
    }

    /**
     * Retrieves all plans created by a specific user (Author).
     */
    public async findByAuthor(author: string): Promise<OperationPlans[]> {
        const records = await this.operationPlansSchema.find({ "audit.createdBy": author });
        return records.map(record => OperationPlansMap.toDomain(record));
    }

    /**
     * Finds a plan that matches both the specific date and the algorithm used.
     */
    public async findByDateAndAlgorithm(date: Date, algorithm: string): Promise<OperationPlans | null> {
        const start = new Date(date);
        start.setHours(0,0,0,0);
        const end = new Date(date);
        end.setHours(23,59,59,999);

        const record = await this.operationPlansSchema.findOne({
            targetDay: { $gte: start, $lte: end },
            algorithm: algorithm
        });

        return record ? OperationPlansMap.toDomain(record) : null;
    }
}