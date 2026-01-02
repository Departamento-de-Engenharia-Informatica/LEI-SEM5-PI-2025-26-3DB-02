/**
 * Interface for IncidentTypes Repository.
 * Defines the contract for persistence operations related to Incident Types.
 */

import { Repo } from "../../core/infra/Repo";
import { IncidentTypes } from "../../domain/Incidents/IncidentsType/IncidentsTypes";

export interface IIncidentTypesRepo extends Repo<IncidentTypes> {
    /**
     * Persists an incident type aggregate to the database.
     */
    save(type: IncidentTypes): Promise<IncidentTypes>;

    /**
     * Retrieves an incident type by its unique code.
     */
    findByCode(code: string): Promise<IncidentTypes | null>;

    /**
     * Retrieves all incident types from the database.
     */
    findAll(): Promise<IncidentTypes[]>;

    /**
     * Retrieves all incident types that match the optional filters.
     */
    findAllWithFilters(filters: {
        parentTypeCode?: string;
        severity?: string;
        name?: string;
    }): Promise<IncidentTypes[]>;

    /**
     * Deletes an incident type by its unique code.
     */
    deleteByCode(code: string): Promise<boolean>;
}
