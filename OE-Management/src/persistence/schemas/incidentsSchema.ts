/**
 * Incidents Persistence Schema
 * Defines the data structure for Incidents.
 * Stores only incidentTypeId (no embedded Incident Type snapshot).
 */

import { IIncidentsPersistence } from "../../dataschema/IIncidentsPersistence";
import mongoose from "mongoose";

const IncidentsSchema = new mongoose.Schema(
    {
        // Unique identifier mapping to the Domain Entity
        domainId: { type: String, unique: true, index: true },

        // Reference to the Incident Type code, indexed for optimized query performance
        incidentTypeId: { type: String, required: true, index: true },

        // Incident start timestamp
        startTime: { type: Date, required: true, index: true },

        // Optional incident end timestamp
        endTime: { type: Date, default: null },

        // Free-text description of what happened
        description: { type: String, required: true },

        // Responsible user (creator)
        createdBy: { type: String, required: true, index: true },

        // Scope of impact (ALL_ONGOING | SPECIFIC | UPCOMING)
        scope: { type: String, required: true, index: true },

        // List of affected VVE identifiers (used mainly for SPECIFIC scope)
        affectedVveIds: { type: [String], default: [] },

        // Optional upcoming impact window (used when scope is UPCOMING)
        upcomingFrom: { type: Date, default: null },
        upcomingTo: { type: Date, default: null },

        // Current status (ACTIVE | RESOLVED)
        status: { type: String, required: true, index: true },

        // Computed duration in minutes when resolved
        durationMinutes: { type: Number, default: null }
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
