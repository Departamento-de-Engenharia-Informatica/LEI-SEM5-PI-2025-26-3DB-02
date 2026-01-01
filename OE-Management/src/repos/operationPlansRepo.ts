import { Service, Container } from 'typedi';
import mongoose from 'mongoose';
import { Model, Document } from 'mongoose';
import { IOperationPlansRepo } from './IRepos/IOperationPlansRepo';
import { OperationPlans } from '../domain/operationPlan/OperationPlans';
import { OperationPlansId } from '../domain/operationPlan/OperationPlansId';
import { OperationPlan } from '../domain/operationPlan/OperationPlan';
import { OperationPlanMap } from '../mappers/OperationPlanMap';
import { OperationPlansMap } from '../mappers/OperationPlansMap';
import { IOperationPlansPersistence } from '../dataschema/IOperationPlansPersistence';
import config from '../config';
import axios from 'axios';
import https from 'https';

/**
 * Mongoose implementation of the IOperationPlansRepo.
 * Manages the persistence of OperationPlans and their associated child items.
 */
@Service({ name: config.repos.operationPlans.name })
export default class OperationPlansRepo implements IOperationPlansRepo {

    /**
     * Parameterless constructor.
     * Decouples the repository's instantiation from the Mongoose model lifecycle.
     * This prevents the application from crashing if the repository is loaded
     * before the database models have been fully registered in the DI container.
     */
    constructor() {}

    /**
     * Lazy-loaded getter for the Master Operation Plans Mongoose Model.
     * Instead of eager constructor injection, this property resolves the
     * 'operationPlansSchema' from the TypeDI Container only when a database
     * operation is actually performed.
     */
    private get operationPlansSchema(): Model<IOperationPlansPersistence & Document> {
        return Container.get('operationPlansSchema');
    }

    /**
     * Checks if an OperationPlans aggregate already exists in the database.
     * @param operationPlans The aggregate to check for existence.
     * @returns True if a record exists, otherwise false.
     */
    public async exists(operationPlans: OperationPlans): Promise<boolean> {
        const idX = operationPlans.id instanceof OperationPlansId
            ? (operationPlans.id as OperationPlansId).id.toValue()
            : operationPlans.id;

        const res = await this.operationPlansSchema.findOne({ domainId: idX });
        return !!res;
    }

    /**
     * Saves or updates the OperationPlans Aggregate.
     * Uses an upsert logic for the master record and replaces child items to ensure consistency.
     * @param operationPlans The aggregate to persist.
     * @returns The persisted aggregate.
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

        return operationPlans;
    }

    /**
     * Deletes a single OperationPlans aggregate by its domainId and cleans its child items.
     * @param domainId The OperationPlans domainId.
     */
    public async deleteById(domainId: string): Promise<void> {
        if (!domainId) return;

        const itemModel = mongoose.model('OperationPlanItems');

        await this.operationPlansSchema.deleteOne({ domainId });
        await itemModel.deleteMany({ parentOperationPlanId: domainId });
    }

    /**
     * Deletes all OperationPlans aggregates within a date range and cleans their child items.
     * @param start The start of the range.
     * @param end The end of the range.
     */
    public async deleteByDateRange(start: Date, end: Date): Promise<void> {
        const rangeStart = new Date(start);
        rangeStart.setHours(0, 0, 0, 0);

        const rangeEnd = new Date(end);
        rangeEnd.setHours(23, 59, 59, 999);

        // 1. Find the domainIds first, so we can also delete the children
        const parents = await this.operationPlansSchema.find(
            { targetDay: { $gte: rangeStart, $lte: rangeEnd } },
            { domainId: 1 }
        );

        const ids = parents
            .map(p => (p as any)?.domainId)
            .filter((x: any) => !!x)
            .map((x: any) => String(x));

        if (ids.length === 0) return;

        const itemModel = mongoose.model('OperationPlanItems');

        // 2. Delete parents
        await this.operationPlansSchema.deleteMany({ domainId: { $in: ids } });

        // 3. Delete children
        await itemModel.deleteMany({ parentOperationPlanId: { $in: ids } });
    }

    /**
     * Retrieves all OperationPlans aggregates with their child plans.
     * @returns A list of fully hydrated OperationPlans aggregates.
     */
    public async findAll(): Promise<OperationPlans[]> {
        const records = await this.operationPlansSchema.find();
        const itemModel = mongoose.model('OperationPlanItems');

        const fullPlans = await Promise.all(records.map(async (record) => {
            const raw = record.toObject();

            const items = await itemModel.find({
                parentOperationPlanId: raw.domainId
            });

            const mappedPlans = items
                .map(p => OperationPlanMap.toDomain(p))
                .filter((p): p is OperationPlan => !!p);

            const rawAggregate = {
                domainId: raw.domainId,
                scheduledVessels: raw.scheduledVessels,
                targetDay: raw.targetDay,
                totalDelayMinutes: raw.totalDelayMinutes,
                vvnIds: raw.vvnIds || [],
                algorithm: raw.algorithm,
                warnings: raw.warnings || [],
                plans: mappedPlans,
                audit: raw.audit
            };

            return OperationPlansMap.toDomain(rawAggregate);
        }));

        return fullPlans.filter((p): p is OperationPlans => !!p);
    }

    /**
     * Retrieves an aggregate by its domain identifier.
     * @param id The OperationPlansId or string domainId.
     * @returns The hydrated OperationPlans aggregate if found, otherwise null.
     */
    public async findById(id: OperationPlansId | string): Promise<OperationPlans | null> {
        const domainId = id instanceof OperationPlansId ? id.id.toValue() : id;
        const record = await this.operationPlansSchema.findOne({ domainId });
        if (!record) return null;

        const itemModel = mongoose.model('OperationPlanItems');
        const items = await itemModel.find({ parentOperationPlanId: domainId });

        const aggregateWithItems = { ...record.toObject(), plans: items };
        return OperationPlansMap.toDomain(aggregateWithItems);
    }

    /**
     * Searches for a plan by an exact date by querying the range from 00:00 to 23:59.
     * @param date The day to search for.
     * @returns The OperationPlans aggregate if found, otherwise null.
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
     * @param author The author identifier (usually email).
     * @returns A list of OperationPlans created by that author.
     */
    public async findByAuthor(author: string): Promise<OperationPlans[]> {
        const records = await this.operationPlansSchema.find({ "audit.createdBy": author });
        return records.map(r => OperationPlansMap.toDomain(r)).filter((p): p is OperationPlans => !!p);
    }

    /**
     * Finds a plan that matches both the specific date and the algorithm used.
     * @param date The day to search for.
     * @param algorithm The algorithm used to generate the plan.
     * @returns The OperationPlans aggregate if found, otherwise null.
     */
    public async findByDateAndAlgorithm(date: Date, algorithm: string): Promise<OperationPlans | null> {
        const start = new Date(date);
        start.setHours(0, 0, 0, 0);

        const end = new Date(date);
        end.setHours(23, 59, 59, 999);

        const record = await this.operationPlansSchema.findOne({
            targetDay: { $gte: start, $lte: end },
            algorithm
        });

        return record ? OperationPlansMap.toDomain(record) : null;
    }

    /**
     * Retrieves all OperationPlans aggregates within a specific date range.
     * This method ensures the aggregate is fully loaded by manually fetching
     * associated child plan items from the secondary collection.
     * @param startDate The starting date of the query period.
     * @param endDate The ending date of the query period.
     * @returns A promise that resolves to an array of fully populated OperationPlans aggregates.
     */
    public async findByDateRange(startDate: Date, endDate: Date): Promise<OperationPlans[]> {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);

        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);

        const records = await this.operationPlansSchema.find({
            targetDay: { $gte: start, $lte: end }
        });

        const itemModel = mongoose.model('OperationPlanItems');

        const fullPlans = await Promise.all(records.map(async (record) => {
            const rawAggregate: any = record.toObject();

            const items = await itemModel.find({
                parentOperationPlanId: rawAggregate.domainId
            });

            rawAggregate.plans = items;

            return OperationPlansMap.toDomain(rawAggregate);
        }));

        return fullPlans.filter((p): p is OperationPlans => !!p);
    }

    /**
     * Retrieves the parent OperationPlans aggregate for a specific Vessel Visit Notification (VVN) ID.
     * @param vvnId The unique Vessel Visit Notification identifier to search for.
     * @returns The full OperationPlans aggregate if found, otherwise null.
     */
    public async findByVvnId(vvnId: string): Promise<OperationPlans | null> {
        const itemModel = mongoose.model('OperationPlanItems');
        const item = await itemModel.findOne({ vvnId });
        if (!item) return null;

        const record = await this.operationPlansSchema.findOne({ domainId: item.parentOperationPlanId });
        return record ? OperationPlansMap.toDomain(record) : null;
    }

    /**
     * Retrieves all individual Operation Plan items associated with a specific VVN
     * across all Operational Plans.
     * @param vvnId The Vessel Visit Notification identifier.
     * @returns A promise resolving to all OperationPlan domain objects for that VVN.
     */
    public async findAllItemsByVvnId(vvnId: string): Promise<OperationPlan[]> {
        const itemModel = mongoose.model('OperationPlanItems');
        const items = await itemModel.find({ vvnId });

        if (!items || items.length === 0) return [];

        return items
            .map(item => OperationPlanMap.toDomain(item))
            .filter((item): item is OperationPlan => !!item);
    }

    /**
     * Returns VVNs that do not yet have an associated Operation Plan for a given day.
     * Supports the "Missing Plans" flow (US 4.1.5).
     * @param date The day to inspect (Date normalized to day bounds).
     * @returns A list of VVNs without a local Operation Plan.
     */
    public async findMissingVvnsByDate(date: Date): Promise<any[]> {
        const start = new Date(date);
        start.setHours(0, 0, 0, 0);

        const end = new Date(date);
        end.setHours(23, 59, 59, 999);

        const httpsAgent = new https.Agent({ rejectUnauthorized: false });

        const vvnsUrl = `${config.portManagement.baseUrl}${config.portManagement.endpoints.vesselVisits}`;
        const visitsRes = await axios.get(vvnsUrl, { httpsAgent });

        const vvnsForDay = (visitsRes.data || []).filter((v: any) => {
            const eta = v?.eta ? new Date(v.eta) : null;
            if (!eta || isNaN(eta.getTime())) return false;
            return eta >= start && eta <= end;
        });

        const planRecords = await this.operationPlansSchema.find({
            targetDay: { $gte: start, $lte: end }
        });

        const itemModel = mongoose.model('OperationPlanItems');
        const persistedVvnIds = new Set<string>();

        await Promise.all(planRecords.map(async (plan) => {
            const planDomainId = (plan as any).domainId;
            const items = await itemModel.find({ parentOperationPlanId: planDomainId });
            items.forEach((it: any) => {
                if (it?.vvnId) persistedVvnIds.add(String(it.vvnId));
            });
        }));

        const missing = vvnsForDay.filter((v: any) => !persistedVvnIds.has(String(v.id)));

        return missing.map((v: any) => ({
            id: v.id,
            eta: v.eta,
            etd: v.etd,
            vesselId: v.vesselId
        }));
    }
    public async findChildById(
        operationPlanId: string
    ): Promise<OperationPlan | null> {

        const itemModel = mongoose.model('OperationPlanItems');

        const record = await itemModel.findOne({
            domainId: operationPlanId   // ✅ IMPORTANT CHANGE
        });

        if (!record) return null;

        return OperationPlanMap.toDomain(record.toObject());
    }
}
