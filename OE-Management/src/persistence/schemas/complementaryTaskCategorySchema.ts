/**
 * ComplementaryTaskCategory Persistence Schema
 * * This schema defines the MongoDB structure for Task Categories.
 * * It includes a unique domainId to map the DDD Aggregate ID to the database.
 */

import { IComplementaryTaskCategoryPersistence } from '../../dataschema/IComplementaryTaskCategoryPersistence';
import mongoose from 'mongoose';

const ComplementaryTaskCategorySchema = new mongoose.Schema(
    {
        // Unique identifier for the domain entity
        domainId: { type: String, unique: true },

        // Display name of the category
        name: { type: String, required: true },

        // Detailed description of the category
        description: { type: String, required: true },

        // Optional estimated duration for tasks in this category
        duration: { type: Number }
    },
    {
        // Automatically manages createdAt and updatedAt fields
        timestamps: true
    }
);

export default mongoose.model<IComplementaryTaskCategoryPersistence & mongoose.Document>(
    'ComplementaryTaskCategory',
    ComplementaryTaskCategorySchema
);