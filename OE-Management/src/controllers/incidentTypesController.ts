/**
 * IncidentTypes Controller
 * Manages HTTP endpoints for incident type administration.
 */

import { Request, Response, NextFunction } from "express";
import { Service, Container } from "typedi";
import config from "../config";
import IIncidentTypesController from "./IControllers/IIncidentTypesController";
import IIncidentTypesService from "../services/IServices/IIncidentTypesService";
import { IIncidentTypesDTO } from "../dto/IIncidentTypeDTO";
import { Result } from "../core/logic/Result";

@Service({ name: config.controllers.incidentTypes.name })
export default class IncidentTypesController implements IIncidentTypesController {
    constructor() {}

    private get typesService(): IIncidentTypesService {
        return Container.get(config.services.incidentTypes.name);
    }

    private readResultError(r: Result<any>): any {
        const anyR = r as any;
        return anyR.errorValue ?? anyR.error ?? "Unknown error";
    }

    /**
     * POST /incident-types
     * Creates a new incident type.
     */
    public async createType(req: Request, res: Response, next: NextFunction) {
        try {
            const result = (await this.typesService.createType(req.body as IIncidentTypesDTO)) as Result<IIncidentTypesDTO>;

            if (result.isFailure) {
                return res.status(400).json({ error: this.readResultError(result) });
            }

            return res.status(201).json(result.getValue());
        } catch (e) {
            return next(e);
        }
    }

    /**
     * GET /incident-types
     * Lists incident types, optionally filtered by parentTypeCode, severity, name.
     */
    public async listAll(req: Request, res: Response, next: NextFunction) {
        try {
            const filters = {
                parentTypeCode: req.query.parentTypeCode as string,
                severity: req.query.severity as string,
                name: req.query.name as string
            };

            const result = (await this.typesService.listAll(filters)) as Result<IIncidentTypesDTO[]>;

            if (result.isFailure) {
                return res.status(400).json({ error: this.readResultError(result) });
            }

            const list = result.getValue() ?? [];
            if (list.length === 0) {
                return res.status(200).json({ message: "No incident types have been found." });
            }

            return res.status(200).json(list);
        } catch (e) {
            return next(e);
        }
    }

    /**
     * GET /incident-types/:code
     * Retrieves an incident type by code.
     */
    public async getByCode(req: Request, res: Response, next: NextFunction) {
        try {
            const { code } = req.params;

            const result = (await this.typesService.getByCode(code)) as Result<IIncidentTypesDTO>;

            if (result.isFailure) {
                return res.status(404).json({ error: this.readResultError(result) });
            }

            return res.status(200).json(result.getValue());
        } catch (e) {
            return next(e);
        }
    }

    /**
     * PUT /incident-types/:code
     * Updates an incident type by code.
     */
    public async updateType(req: Request, res: Response, next: NextFunction) {
        try {
            const { code } = req.params;

            const result = (await this.typesService.updateType(code, req.body as IIncidentTypesDTO)) as Result<IIncidentTypesDTO>;

            if (result.isFailure) {
                return res.status(400).json({ error: this.readResultError(result) });
            }

            return res.status(200).json(result.getValue());
        } catch (e) {
            return next(e);
        }
    }

    /**
     * DELETE /incident-types/:code
     * Deletes an incident type by code.
     */
    public async deleteType(req: Request, res: Response, next: NextFunction) {
        try {
            const { code } = req.params;

            const result = (await this.typesService.deleteType(code)) as Result<void>;

            if (result.isFailure) {
                return res.status(404).json({ error: this.readResultError(result) });
            }

            return res.status(204).send();
        } catch (e) {
            return next(e);
        }
    }
}
