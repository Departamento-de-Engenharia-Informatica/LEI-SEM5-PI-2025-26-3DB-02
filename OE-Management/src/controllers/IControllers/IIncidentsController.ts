/**
 * Interface for the Incidents Controller.
 * Defines the contract for managing the lifecycle and queries of incidents.
 */

import { Request, Response, NextFunction } from "express";

export default interface IIncidentsController {
    /**
     * Handles the creation of a new incident.
     * Expects incident data in the request body.
     */
    createIncident(req: Request, res: Response, next: NextFunction): Promise<any>;

    /**
     * Handles requests to list incidents.
     * Supports filtering through query parameters
     * (vessel, date range, severity, status, scope, etc.).
     */
    listIncidents(req: Request, res: Response, next: NextFunction): Promise<any>;

    /**
     * Retrieves a single incident by its identifier.
     */
    getIncidentById(req: Request, res: Response, next: NextFunction): Promise<any>;

    /**
     * Handles updates to an existing incident.
     * Can update description, scope, status, type, VVEs, timestamps, etc.
     */
    updateIncident(req: Request, res: Response, next: NextFunction): Promise<any>;

    /**
     * Resolves an incident by setting its endTime.
     * Duration is computed automatically.
     */
    resolveIncident(req: Request, res: Response, next: NextFunction): Promise<any>;

    /**
     * Attaches a VVE id to an incident
     * (mainly for SPECIFIC scope incidents).
     */
    attachVve(req: Request, res: Response, next: NextFunction): Promise<any>;

    /**
     * Detaches a VVE id from an incident
     * (mainly for SPECIFIC scope incidents).
     */
    detachVve(req: Request, res: Response, next: NextFunction): Promise<any>;

    /**
     * Deletes an incident by its identifier.
     * Only allowed when business rules permit.
     */
    deleteIncident(req: Request, res: Response, next: NextFunction): Promise<any>;
}
