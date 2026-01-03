/**
 * Incident Type DTO
 * Represents a category of incidents used to classify operational issues.
 */
export type IncidentSeverity = 'MINOR' | 'MAJOR' | 'CRITICAL';

export interface IncidentTypeDto {
  id: string;
  name: string;
  description: string;
  severity: string;
}

/**
 * Create Incident Type payload (POST /incident-types)
 */
export interface CreateIncidentTypeRequest {
  id: string;
  name: string;
  description: string;
  severity: string;
}
