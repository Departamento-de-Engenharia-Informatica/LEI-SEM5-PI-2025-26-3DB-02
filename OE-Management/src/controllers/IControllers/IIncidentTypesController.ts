/**
 * Interface for the IncidentTypes Controller.
 * Defines the contract for administrative operations related to incident types.
 */
import { Request, Response, NextFunction } from "express";

export default interface IIncidentTypesController {
    /**
     * Handles the creation of a new incident type (e.g., Environmental Conditions, Fog).
     */
    createType(req: Request, res: Response, next: NextFunction);

    /**
     * Handles requests to retrieve all available incident types.
     * Supports optional filtering via query parameters.
     */
    listAll(req: Request, res: Response, next: NextFunction);

    /**
     * Retrieves an incident type by its code.
     */
    getByCode(req: Request, res: Response, next: NextFunction): Promise<Response | void>;

    /**
     * Updates an existing incident type by code.
     */
    updateType(req: Request, res: Response, next: NextFunction): Promise<Response | void>;

    /**
     * Deletes an incident type by code.
     */
    deleteType(req: Request, res: Response, next: NextFunction): Promise<Response | void>;
}
