/**
 * Interface for the IncidentTypes Controller.
 * Defines the contract for all Incident Type endpoints.
 */

import { Request, Response, NextFunction } from "express";

export default interface IIncidentTypesController {

    /**
     * Creates a new incident type.
     */
    createIncidentType(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void>;

    /**
     * Retrieves all incident types, optionally filtered.
     */
    listAll(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void>;

    /**
     * Retrieves a single incident type by its code.
     */
    getByCode(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void>;

    /**
     * Updates an existing incident type.
     */
    updateIncidentType(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void>;

    /**
     * Deletes an incident type by its code.
     */
    deleteIncidentType(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void>;
}
