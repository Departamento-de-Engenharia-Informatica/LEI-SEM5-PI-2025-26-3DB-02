/**
 * Interface for Incidents Repository.
 * Defines the data access contract for specific Incidents.
 */

import { Repo } from "../../core/infra/Repo";
import { Incidents } from "../../domain/Incidents/Incidents";
import { IncidentsId } from "../../domain/Incidents/IncidentsId";
import { IncidentsStatus } from "../../domain/Incidents/IncidentsStatus";
import { IncidentsScope } from "../../domain/Incidents/IncidentsScope";

export interface IIncidentsRepo extends Repo<Incidents> {
    /**
     * Persists an incident entity to the database.
     */
    save(incident: Incidents): Promise<Incidents>;

    /**
     * Retrieves an incident by its unique identifier.
     */
    findById(id: IncidentsId | string): Promise<Incidents | null>;

    /**
     * Retrieves all incidents in the system.
     */
    findAll(): Promise<Incidents[]>;

    /**
     * Finds incidents that are currently active (not resolved).
     */
    findActive(): Promise<Incidents[]>;

    /**
     * Retrieves incidents that match the given optional filters.
     *
     * @param filters Filtering criteria
     * @param filters.vesselId Optional vessel identifier to filter incidents
     * @param filters.severity Optional severity filter (derived from IncidentType)
     * @param filters.status Optional incident status (ACTIVE, RESOLVED)
     * @param filters.dateFrom Optional start date to filter incidents
     * @param filters.dateTo Optional end date to filter incidents
     */
    findAllWithFilters(filters: {
        vesselId?: string;
        incidentTypeId?: string;
        status?: string | IncidentsStatus;
        scope?: string | IncidentsScope;
        dateFrom?: Date;
        dateTo?: Date;
        createdBy?: string;
    }): Promise<Incidents[]>;

    /**
     * Associates a VVE with an incident by its domain identifier.
     */
    attachVve(incidentId: IncidentsId | string, vveId: string): Promise<boolean>;

    /**
     * Detaches a VVE from an incident by its domain identifier.
     */
    detachVve(incidentId: IncidentsId | string, vveId: string): Promise<boolean>;
}
