/**
 * ComplementaryTask Persistence Schema
 * * Defines the data structure for specific Complementary Tasks.
 * * Features an embedded Category object for data snapshotting and indexing on vveId.
 */

import { IComplementaryTaskPersistence } from '../../dataschema/IComplementaryTaskPersistence';
import mongoose from 'mongoose';

const ComplementaryTaskSchema = new mongoose.Schema(
    {
        // Unique identifier mapping to the Domain Aggregate
        domainId: { type: String, unique: true },

        // Embedded Category details to maintain data integrity at the time of creation
        category: {
            domainId: { type: String, required: true },
            name: { type: String, required: true },
            description: { type: String },
            duration: { type: Number }
        },

        // The team assigned to perform this task
        responsibleTeam: { type: String, required: true },

        // Scheduled start time
        startTime: { type: Date, required: true },

        // Actual or scheduled end time
        endTime: { type: Date },

        // Current lifecycle status (e.g., ongoing, completed)
        status: { type: String, required: true },

        // Flag indicating if the task interferes with standard vessel operations
        impactsOperations: { type: Boolean, required: true },

        // Reference to the Vessel Visit Event, indexed for optimized query performance
        vveId: { type: String, required: true, index: true }
    },
    {
        // Enables automatic tracking of document creation and modification dates
        timestamps: true
    }
);

export default mongoose.model<IComplementaryTaskPersistence & mongoose.Document>(
    'ComplementaryTask',
    ComplementaryTaskSchema
);