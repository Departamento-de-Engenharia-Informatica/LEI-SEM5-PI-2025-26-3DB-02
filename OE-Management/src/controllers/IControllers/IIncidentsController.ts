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
    createIncident(req: Request, res: Response, next: NextFunction);

    /**
     * Handles requests to list incidents.
     * Typically supports filtering through query parameters.
     */
    listIncidents(req: Request, res: Response, next: NextFunction);

    /**
     * Handles updates to an existing incident.
     */
    updateIncident(req: Request, res: Response, next: NextFunction);

    /**
     * Resolves an incident by setting its endTime.
     */
    resolveIncident(req: Request, res: Response, next: NextFunction);

    /**
     * Attaches a VVE id to an incident (mainly for SPECIFIC scope).
     */
    attachVve(req: Request, res: Response, next: NextFunction);

    /**
     * Detaches a VVE id from an incident (mainly for SPECIFIC scope).
     */
    detachVve(req: Request, res: Response, next: NextFunction);
}
