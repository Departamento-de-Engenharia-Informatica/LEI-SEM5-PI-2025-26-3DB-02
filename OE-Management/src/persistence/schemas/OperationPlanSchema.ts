// Schema Mongoose para Operation Plans persistidos no MongoDB do OEM.

import mongoose from 'mongoose';

const OperationPlanSchema = new mongoose.Schema(
    {
        domainId: { type: String, unique: true, index: true },
        date: { type: String, index: true, required: true },

        plan: { type: Object, required: true },

        meta: {
            algorithm: { type: String, required: true },
            generatedAt: { type: Date, required: true },
        },
    },
    { timestamps: true }
);

export default mongoose.model('OperationPlan', OperationPlanSchema);
