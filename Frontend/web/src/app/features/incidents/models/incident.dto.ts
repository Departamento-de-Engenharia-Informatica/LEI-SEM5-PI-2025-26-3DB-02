/**
 * Incident DTO
 * Represents an operational incident recorded during vessel execution.
 * Used for API communication and UI rendering.
 */
export interface IncidentDto {
  id: string;

  incidentTypeId: string;

  startTime: string;
  endTime?: string | null;

  description: string;
  createdBy: string;

  scope: string;
  affectedVveIds: string[];

  upcomingFrom?: string | null;
  upcomingTo?: string | null;

  status: string;
  durationMinutes?: number | null;
}

/**
 * Create Incident payload (matches OpenAPI schema in incidentsRoute.ts)
 */
export interface CreateIncidentRequest {
  id?: string;
  incidentTypeId: string;
  startTime: string;
  endTime?: string | null;
  description: string;
  createdBy: string;
  scope: string;
  affectedVveIds?: string[];
  upcomingFrom?: string | null;
  upcomingTo?: string | null;
  status: string;
}

/**
 * Update Incident payload (PUT /incidents/{id})
 * Your backend route is /incidents/:id, so id comes from path.
 */
export interface UpdateIncidentRequest {
  description?: string;
  incidentTypeId?: string;
  scope?: string;
  affectedVveIds?: string[];
  upcomingFrom?: string | null;
  upcomingTo?: string | null;
  status?: string;
  endTime?: string | null;
}

/**
 * Resolve Incident payload (PATCH /incidents/{id}/resolve)
 */
export interface ResolveIncidentRequest {
  endTime: string;
}

/**
 * Attach or detach VVE payload
 */
export interface AttachDetachVveRequest {
  vveId: string;
}
