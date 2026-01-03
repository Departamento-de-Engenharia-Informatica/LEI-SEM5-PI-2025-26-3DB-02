/**
 * Interface for Incidents Service.
 * Defines business logic operations for the lifecycle of incidents.
 */

import { Result } from "../../core/logic/Result";
import { IIncidentDTO } from "../../dto/IIncidentDTO";

export interface IIncidentsService {
    /**
     * Records a new incident.
     */
    recordIncident(dto: IIncidentDTO): Promise<Result<IIncidentDTO>>;

    /**
     * Lists incidents filtered by criteria such as vessel, date range, severity, or status.
     */
    listIncidents(filters: {
        vesselName?: string;
        incidentTypeId?: string;
        severity?: string;
        status?: string;
        scope?: string;
        dateFrom?: string;
        dateTo?: string;
        createdBy?: string;
    }): Promise<Result<IIncidentDTO[]>>;

    /**
     * Reads a single incident by id.
     */
    getIncidentById(id: string): Promise<Result<IIncidentDTO>>;

    /**
     * Updates an incident (edit fields, attach or detach VVEs, resolve incident, etc.).
     */
    updateIncident(dto: IIncidentDTO): Promise<Result<IIncidentDTO>>;

    /**
     * Resolves an incident by setting the end time.
     */
    resolveIncident(id: string, endTime: string): Promise<Result<IIncidentDTO>>;

    /**
     * Deletes an incident by id.
     */
    deleteIncident(id: string): Promise<Result<boolean>>;

    /**
     * Attaches a VVE to an incident.
     */
    attachVve(incidentId: string, vveId: string): Promise<Result<boolean>>;

    /**
     * Detaches a VVE from an incident.
     */
    detachVve(incidentId: string, vveId: string): Promise<Result<boolean>>;
}
