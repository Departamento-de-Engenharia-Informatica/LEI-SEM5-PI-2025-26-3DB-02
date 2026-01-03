/**
 * Interface for Incidents Repository.
 * Defines the data access contract for Incidents aggregate.
 */

import { Repo } from "../../core/infra/Repo";
import { Incidents } from "../../domain/Incidents/Incidents";
import { IncidentsId } from "../../domain/Incidents/IncidentsId";
import { IncidentsStatus } from "../../domain/Incidents/IncidentsStatus";
import { IncidentsScope } from "../../domain/Incidents/IncidentsScope";

export interface IIncidentsRepo extends Repo<Incidents> {
    /**
     * Persists an Incident aggregate.
     * Can be used as upsert (create or update).
     */
    save(incident: Incidents): Promise<Incidents>;

    /**
     * Checks if an Incident exists by its domain identifier.
     */
    existsById(id: IncidentsId | string): Promise<boolean>;

    /**
     * Retrieves an Incident by its domain identifier.
     */
    findById(id: IncidentsId | string): Promise<Incidents | null>;

    /**
     * Deletes an Incident by its domain identifier.
     */
    deleteById(id: IncidentsId | string): Promise<boolean>;

    /**
     * Retrieves all Incidents.
     */
    findAll(): Promise<Incidents[]>;

    /**
     * Retrieves all active (non-resolved) Incidents.
     */
    findActive(): Promise<Incidents[]>;

    /**
     * Retrieves Incidents that match the given optional filters.
     *
     * Note:
     * - dateFrom / dateTo are applied to startTime
     * - vveIds is used to filter incidents affecting specific VVEs
     */
    findAllWithFilters(filters: {
        incidentTypeId?: string;
        status?: IncidentsStatus | string;
        scope?: IncidentsScope | string;
        dateFrom?: Date;
        dateTo?: Date;
        createdBy?: string;
        vveIds?: string[];
    }): Promise<Incidents[]>;

    /**
     * Associates a VVE with an Incident.
     */
    attachVve(incidentId: IncidentsId | string, vveId: string): Promise<boolean>;

    /**
     * Detaches a VVE from an Incident.
     */
    detachVve(incidentId: IncidentsId | string, vveId: string): Promise<boolean>;
}
