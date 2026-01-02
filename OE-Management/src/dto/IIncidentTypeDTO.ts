/**
 * Incident Type DTO
 * Represents the classification of an operational incident.
 * Used to transfer incident type data between backend and frontend.
 */

export interface IIncidentTypeDTO {
    // Unique identifier of the incident type (e.g., "T-INC001")
    id: string;

    // Human-readable name of the incident type
    name: string;

    // Detailed description of the incident type
    description: string;

    // Severity classification (e.g., MINOR, MAJOR, CRITICAL)
    severity: string;

    // Optional parent type identifier (for hierarchical grouping)
    parentTypeId?: string;
}
