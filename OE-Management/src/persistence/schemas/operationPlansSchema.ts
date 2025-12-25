import mongoose from 'mongoose';
import { IOperationPlansPersistence } from '../../dataschema/IOperationPlansPersistence';

/**
 * 1. ITEM SCHEMA (The details table/collection)
 * Represents an individual vessel assignment within the daily schedule.
 */
const OperationPlanSchema = new mongoose.Schema({
    domainId: { type: String, required: true },
    // Link to the parent Aggregate (OperationPlans domainId)
    parentOperationPlanId: { type: String, required: true, index: true },
    sequentialId: { type: Number, required: true },
    vvnId: { type: String, required: true },
    vesselId: { type: String, required: true },
    dockId: { type: String, required: true },
    craneId: { type: String },
    storageId: { type: String },
    staffIds: [{ type: String }],
    startHour: { type: Number },
    endHour: { type: Number },
    arrivalHour: { type: Number },
    desiredDepartureHour: { type: Number },
    delayMinutes: { type: Number },
    status: { type: String, required: true }
}, {
    _id: true // Internal MongoDB ID enabled for individual plan tracking
});

// Model for the individual plan items (Vessel Assignments)
const OperationPlanItemModel = mongoose.model('OperationPlanItems', OperationPlanSchema, 'operationplan_plans');

/**
 * 2. MAIN SCHEMA (The Summary/Master table)
 * Represents the aggregate root for a full day's operation planning.
 */
const OperationPlansSchema = new mongoose.Schema(
    {
        domainId: { type: String, unique: true },
        targetDay: { type: Date, required: true, index: true },
        totalDelayMinutes: { type: Number, default: 0 },
        scheduledVessels: { type: Number, default: 0 },
        algorithm: { type: String, required: true },

        /** Audit Trail Metadata */
        audit: {
            createdAt: { type: Date, default: Date.now },
            createdBy: { type: String, required: true },
            updatedAt: { type: Date, default: Date.now },
            updatedBy: { type: String, required: true },
            reason: { type: String }
        },
        warnings: [{ type: String },],
        vvnIds: [{ type: String }]
    },
    {
        timestamps: false,
        collection: 'operationplans'
    }
);

/**
 * Unique index to prevent duplicate planning for the same day using the same algorithm.
 */
OperationPlansSchema.index({ targetDay: 1, algorithm: 1 }, { unique: true });

// 3. EXPORTS
export { OperationPlanItemModel, OperationPlanSchema };
export default mongoose.model<IOperationPlansPersistence & mongoose.Document>('OperationPlans', OperationPlansSchema);