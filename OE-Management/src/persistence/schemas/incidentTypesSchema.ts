/**
 * IncidentTypes Persistence Schema
 * This schema defines the MongoDB structure for Incident Types.
 * It includes a unique domainId to map the DDD Aggregate ID to the database.
 */

import { IIncidentTypesPersistence } from "../../dataschema/IIncidentTypesPersistence";
import mongoose from "mongoose";

const IncidentTypesSchema = new mongoose.Schema(
    {
        // Unique identifier for the domain aggregate (e.g., "T-INC001")
        domainId: { type: String, unique: true },

        // Stored code for easier querying (usually same as domainId)
        code: { type: String, required: true, index: true },

        // Display name of the incident type
        name: { type: String, required: true },

        // Detailed description of the type
        description: { type: String, required: true },

        // Severity classification suggested by this type
        severity: { type: String, required: true },

        // Optional hierarchy parent code
        parentTypeCode: { type: String }
    },
    {
        // Automatically manages createdAt and updatedAt fields
        timestamps: true
    }
);

export default mongoose.model<IIncidentTypesPersistence & mongoose.Document>(
    "IncidentTypes",
    IncidentTypesSchema
);
