/**
 * Incident Types Search DTO
 *
 * Represents optional query parameters used to filter
 * Incident Types in list operations.
 */
export interface IncidentTypesSearchQuery {
  /** Filter by incident type id (code), e.g. T-INC0001 */
  id?: string;

  /** Filter by incident type name (partial or full) */
  name?: string;

  /** Filter by severity (MINOR | MAJOR | CRITICAL) */
  severity?: string;

  /** Optional parent type code, if hierarchy is used */
  parentTypeCode?: string;
}
