/**
 * Incidents Persistence Interface
 * Represents the raw data structure of an Incident as stored in MongoDB.
 * Uses an embedded Incident Type object for historical data snapshotting.
 */
import { IIncidentTypesPersistence } from "./IIncidentTypesPersistence";

export interface IIncidentsPersistence {
    // Unique identifier used to map the Domain ID to the database
    domainId: string;

    // Embedded Incident Type persistence object
    incidentType: IIncidentTypesPersistence;

    // Reference code for the Incident Type (quick query / filtering)
    incidentTypeId: string;

    // Incident start timestamp
    startTime: Date;

    // Optional incident end timestamp (undefined when active)
    endTime?: Date;

    // Severity at the time of incident creation (snapshot)
    severity: string;

    // Free-text description of the incident
    description: string;

    // Responsible user (creator)
    createdBy: string;

    // Scope of impact (ALL_ONGOING | SPECIFIC | UPCOMING)
    scope: string;

    // List of affected VVEs (used when scope is SPECIFIC)
    affectedVveIds: string[];

    // Optional upcoming impact window (used when scope is UPCOMING)
    upcomingFrom?: Date;
    upcomingTo?: Date;

    // Current status (ACTIVE | RESOLVED)
    status: string;

    // Computed duration in minutes when resolved
    durationMinutes?: number;
}
