
/**
 * Incidents Persistence Schema
 * Defines the data structure for specific Incidents.
 * Features an embedded Incident Type object for data snapshotting and indexing for queries.
 */

import { IIncidentsPersistence } from "../../dataschema/IIncidentsPersistence";
import mongoose from "mongoose";

const IncidentsSchema = new mongoose.Schema(
    {
        // Unique identifier mapping to the Domain Entity
        domainId: { type: String, unique: true },

        // Reference to the Incident Type code, indexed for optimized query performance
        incidentTypeId: { type: String, required: true, index: true },

        // Embedded Incident Type snapshot to keep historical consistency
        incidentType: {
            domainId: { type: String, required: true },
            code: { type: String, required: true },
            name: { type: String, required: true },
            description: { type: String },
            severity: { type: String, required: true },
            parentTypeCode: { type: String }
        },

        // Incident start timestamp
        startTime: { type: Date, required: true, index: true },

        // Optional incident end timestamp
        endTime: { type: Date },

        // Free-text description of what happened
        description: { type: String, required: true },

        // Responsible user (creator)
        createdBy: { type: String, required: true, index: true },

        // Scope of impact (ALL_ONGOING | SPECIFIC | UPCOMING)
        scope: { type: String, required: true, index: true },

        // List of affected VVE identifiers (used mainly for SPECIFIC scope)
        affectedVveIds: { type: [String], default: [] },

        // Optional upcoming impact window (used when scope is UPCOMING)
        upcomingFrom: { type: Date },
        upcomingTo: { type: Date },

        // Current status (ACTIVE | RESOLVED)
        status: { type: String, required: true, index: true },

        // Computed duration in minutes when resolved
        durationMinutes: { type: Number }
    },
    {
        // Enables automatic tracking of document creation and modification dates
        timestamps: true
    }
);

export default mongoose.model<IIncidentsPersistence & mongoose.Document>(
    "Incidents",
    IncidentsSchema
);
