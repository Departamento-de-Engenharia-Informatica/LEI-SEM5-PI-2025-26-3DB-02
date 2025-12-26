import {Service, Inject} from 'typedi';
import mongoose from 'mongoose';
import {Model, Document} from 'mongoose';
import {IOperationPlansRepo} from './IRepos/IOperationPlansRepo';
import {OperationPlans} from '../domain/operationPlan/OperationPlans';
import {OperationPlansId} from '../domain/operationPlan/OperationPlansId';
import {OperationPlanMap} from '../mappers/OperationPlanMap';
import {OperationPlansMap} from '../mappers/OperationPlansMap';
import {IOperationPlansPersistence} from '../dataschema/IOperationPlansPersistence';
import config from '../config';

/**
 * Mongoose implementation of the IOperationPlansRepo.
 * Manages the persistence of OperationPlans and their associated child items.
 */
@Service({name: config.repos.operationPlans.name})
export default class OperationPlansRepo implements IOperationPlansRepo {
    constructor(
        @Inject('operationPlansSchema')
        private operationPlansSchema: Model<IOperationPlansPersistence & Document>
    ) {
    }

    /**
     * Checks if an OperationPlans aggregate already exists in the database.
     */
    public async exists(operationPlans: OperationPlans): Promise<boolean> {
        const idX = operationPlans.id instanceof OperationPlansId
            ? (<OperationPlansId>operationPlans.id).id.toValue()
            : operationPlans.id;

        const res = await this.operationPlansSchema.findOne({domainId: idX});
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
            {domainId: domainIdStr},
            persistenceData,
            {upsert: true}
        );

        try {
            const itemModel = mongoose.model('OperationPlanItems');

            // 2. Remove existing child items to prevent duplicates or orphaned records
            await itemModel.deleteMany({parentOperationPlanId: domainIdStr});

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
        const record = await this.operationPlansSchema.findOne({domainId});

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
            targetDay: {$gte: start, $lte: end}
        });

        return record ? OperationPlansMap.toDomain(record) : null;
    }

    /**
     * Retrieves all plans created by a specific user (Author).
     */
    public async findByAuthor(author: string): Promise<OperationPlans[]> {
        const records = await this.operationPlansSchema.find({"audit.createdBy": author});
        return records.map(record => OperationPlansMap.toDomain(record));
    }

    /**
     * Finds a plan that matches both the specific date and the algorithm used.
     */
    public async findByDateAndAlgorithm(date: Date, algorithm: string): Promise<OperationPlans | null> {
        const start = new Date(date);
        start.setHours(0, 0, 0, 0);
        const end = new Date(date);
        end.setHours(23, 59, 59, 999);

        const record = await this.operationPlansSchema.findOne({
            targetDay: {$gte: start, $lte: end},
            algorithm: algorithm
        });

        return record ? OperationPlansMap.toDomain(record) : null;
    }

    /**
     * Retrieves all OperationPlans aggregates within a specific date range.
     * This method ensures the aggregate is fully loaded by manually fetching
     * associated child plan items from the secondary collection.
     * * @param startDate - The starting date of the query period.
     * @param endDate - The ending date of the query period.
     * @returns A promise that resolves to an array of fully populated OperationPlans aggregates.
     */
    public async findByDateRange(startDate: Date, endDate: Date): Promise<OperationPlans[]> {
        // 1. Normalize the start date to the very beginning of the day (00:00:00) 
        // with a 1-second buffer to ensure precise UTC inclusion.
        const start = new Date(startDate);
        start.setUTCHours(0, 0, 0, 0);
        start.setSeconds(start.getSeconds() - 1);

        // 2. Normalize the end date to the very end of the day (23:59:59)
        // with a 1-second buffer to capture all records within the final day.
        const end = new Date(endDate);
        end.setUTCHours(23, 59, 59, 999);
        end.setSeconds(end.getSeconds() + 1);

        // 3. Fetch all parent aggregate records within the targetDay range
        const records = await this.operationPlansSchema.find({
            targetDay: {
                $gte: start,
                $lte: end
            }
        });

        // 4. Resolve the model for child plan items
        const itemModel = mongoose.model('OperationPlanItems');

        // 5. Hydrate each aggregate record with its corresponding child plans
        const fullPlans = await Promise.all(records.map(async (record) => {
            const rawAggregate = record.toObject();

            // Link child items to the parent using the domainId as the foreign key
            const items = await itemModel.find({
                parentOperationPlanId: rawAggregate.domainId
            });

            rawAggregate.plans = items;

            // Transform the raw data back into the Domain Aggregate via the Mapper
            return OperationPlansMap.toDomain(rawAggregate);
        }));

        // 6. Return only valid domain objects, filtering out any that failed mapping
        return fullPlans.filter(p => !!p);
    }

    /**
     * Retrieves all individual operation plan items associated with a specific VVN across all aggregate plans.
     * This method scans all master plans, fetches their sub-items from the secondary collection,
     * and filters them to provide a complete list of scheduled activities for a vessel.
     * * @param vvnId - The Vessel Visit Notification identifier to search for.
     * @returns A promise resolving to an array of OperationPlan domain objects.
     */
    public async findAllItemsByVvnId(vvnId: string): Promise<OperationPlan[]> {
        // 1. Find all parent aggregates that include this VVN in their index
        const records = await this.operationPlansSchema.find({ vvnIds: vvnId });

        if (!records || records.length === 0) {
            return [];
        }

        const itemModel = mongoose.model('OperationPlanItems');
        let allFilteredItems: OperationPlan[] = [];

        // 2. Iterate through each found aggregate to collect and filter sub-items
        for (const record of records) {
            const rawAggregate = record.toObject();

            // Fetch sub-items from the secondary collection linked to this specific parent
            const items = await itemModel.find({ parentOperationPlanId: rawAggregate.domainId });

            // Map to domain to utilize aggregate logic and filtering
            const aggregate = OperationPlansMap.toDomain({ ...rawAggregate, plans: items });

            if (aggregate) {
                // Filter only the items that match the requested VVN within this specific plan
                const matches = aggregate.plans.filter(p => p.vvnId === vvnId);
                allFilteredItems = allFilteredItems.concat(matches);
            }
        }

        return allFilteredItems;
    }
}