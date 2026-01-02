/**
 * Incident search query params for GET /incidents
 * Matches incidentsRoute.ts query parameters.
 */
export interface IncidentsSearchQuery {
  vesselName?: string;
  incidentTypeId?: string;
  severity?: string;
  status?: string;
  scope?: string;
  dateFrom?: string;
  dateTo?: string;
  createdBy?: string;
}
