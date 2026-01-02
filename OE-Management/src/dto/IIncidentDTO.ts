/**
 * Incident DTO
 * Represents an operational incident recorded during vessel execution.
 * Used for API communication and UI rendering.
 */

import { IIncidentTypeDTO } from "./IIncidentTypeDTO";

export interface IIncidentDTO {
    // Unique identifier of the incident
    id: string;

    // Identifier of the incident type (useful for filters and joins)
    incidentTypeId: string;

    // ISO timestamp for incident start
    startTime: string;

    // Optional ISO timestamp for incident end
    endTime?: string;

    // Description of what happened
    description: string;

    // User who registered the incident
    createdBy: string;

    // Scope of impact (e.g., ALL_ONGOING, SPECIFIC, UPCOMING)
    scope: string;

    // List of affected VVE identifiers
    affectedVveIds: string[];

    // Optional time window for upcoming incidents
    upcomingFrom?: string;
    upcomingTo?: string;

    // Current status of the incident
    status: string;

    // Computed duration in minutes (only present if resolved)
    durationMinutes?: number;
}
