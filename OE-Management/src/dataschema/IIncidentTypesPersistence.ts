/**
 * Incident Types Persistence Interface
 * Represents the raw data structure of an Incident Type as stored in MongoDB.
 * Supports hierarchy via an optional parentTypeCode.
 */
export interface IIncidentTypesPersistence {
    // Unique identifier used to map the Domain ID to the database
    domainId: string;

    // Unique code stored as the aggregate ID (e.g., "T-INC001")
    code: string;

    // Human-readable type name (e.g., "Equipment Failure")
    name: string;

    // Detailed description of the type
    description: string;

    // Severity classification suggested by this type
    severity: string;

    // Optional parent type code to support hierarchy (e.g., "T-INC000")
    parentTypeCode?: string | null;
}
