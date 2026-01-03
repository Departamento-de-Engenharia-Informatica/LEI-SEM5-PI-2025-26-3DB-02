/**
 * Incidents Controller
 *
 * Handles HTTP requests related to the lifecycle of incidents.
 */

import { Request, Response, NextFunction } from "express";
import { Service, Container } from "typedi";
import config from "../config";
import IIncidentsController from "./IControllers/IIncidentsController";
import IIncidentsService from "../services/IServices/IIncidentsService";
import { IIncidentsDTO } from "../dto/IIncidentDTO";
import { Result } from "../core/logic/Result";

@Service({ name: config.controllers.incidents.name })
export default class IncidentsController implements IIncidentsController {
    constructor() {}

    private get incidentsService(): IIncidentsService {
        return Container.get(config.services.incidents.name);
    }

    private readResultError(r: Result<any>): any {
        const anyR = r as any;
        return anyR.errorValue ?? anyR.error ?? "Unknown error";
    }

    /**
     * POST /incidents
     * Records a new incident.
     */
    public createIncident = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const result = (await this.incidentsService.recordIncident(req.body as IIncidentsDTO)) as Result<IIncidentsDTO>;

            if (result.isFailure) {
                return res.status(400).json({ error: this.readResultError(result) });
            }

            return res.status(201).json(result.getValue());
        } catch (e) {
            return next(e);
        }
    };

    /**
     * GET /incidents
     * Lists incidents based on optional query filters.
     */
    public listIncidents = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const filters = {
                vesselName: req.query.vesselName as string,
                incidentTypeId: req.query.incidentTypeId as string,
                severity: req.query.severity as string,
                status: req.query.status as string,
                scope: req.query.scope as string,
                dateFrom: req.query.dateFrom as string,
                dateTo: req.query.dateTo as string,
                createdBy: req.query.createdBy as string
            };

            const result = (await this.incidentsService.listIncidents(filters)) as Result<IIncidentsDTO[]>;

            if (result.isFailure) {
                return res.status(400).json({ error: this.readResultError(result) });
            }

            // Always return an array to keep SPA simpler
            return res.status(200).json(result.getValue() ?? []);
        } catch (e) {
            return next(e);
        }
    };

    /**
     * GET /incidents/:id
     * Reads a single incident by id.
     */
    public getIncidentById = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { id } = req.params;

            const result = (await this.incidentsService.getIncidentById(id)) as Result<IIncidentsDTO>;

            if (result.isFailure) {
                return res.status(404).json({ error: this.readResultError(result) });
            }

            return res.status(200).json(result.getValue());
        } catch (e) {
            return next(e);
        }
    };

    /**
     * PATCH /incidents
     * Updates an incident.
     */
    public updateIncident = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const result = (await this.incidentsService.updateIncident(req.body as IIncidentsDTO)) as Result<IIncidentsDTO>;

            if (result.isFailure) {
                return res.status(404).json({ error: this.readResultError(result) });
            }

            return res.status(200).json(result.getValue());
        } catch (e) {
            return next(e);
        }
    };

    /**
     * PATCH /incidents/:id/resolve
     * Resolves an incident by setting endTime.
     * Body: { endTime: "ISO-8601" }
     */
    public resolveIncident = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { id } = req.params;
            const endTime = (req.body?.endTime as string) ?? "";

            const result = (await this.incidentsService.resolveIncident(id, endTime)) as Result<IIncidentsDTO>;

            if (result.isFailure) {
                return res.status(400).json({ error: this.readResultError(result) });
            }

            return res.status(200).json(result.getValue());
        } catch (e) {
            return next(e);
        }
    };

    /**
     * DELETE /incidents/:id
     * Deletes an incident by id.
     */
    public deleteIncident = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { id } = req.params;

            const result = (await this.incidentsService.deleteIncident(id)) as Result<boolean>;

            if (result.isFailure) {
                return res.status(404).json({ error: this.readResultError(result) });
            }

            return res.status(200).json({ deleted: result.getValue() });
        } catch (e) {
            return next(e);
        }
    };

    /**
     * POST /incidents/:id/attach-vve
     * Body: { vveId: "..." }
     */
    public attachVve = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { id } = req.params;
            const vveId = (req.body?.vveId as string) ?? "";

            const result = (await this.incidentsService.attachVve(id, vveId)) as Result<boolean>;

            if (result.isFailure) {
                const msg = String(this.readResultError(result));
                const code =
                    msg.toLowerCase().includes("resolved") ? 409 :
                        msg.toLowerCase().includes("not found") ? 404 : 400;

                return res.status(code).json({ error: msg });
            }

            return res.status(200).json({ attached: result.getValue() });
        } catch (e) {
            return next(e);
        }
    };

    /**
     * POST /incidents/:id/detach-vve
     * Body: { vveId: "..." }
     */
    public detachVve = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { id } = req.params;
            const vveId = (req.body?.vveId as string) ?? "";

            const result = (await this.incidentsService.detachVve(id, vveId)) as Result<boolean>;

            if (result.isFailure) {
                return res.status(400).json({ error: this.readResultError(result) });
            }

            return res.status(200).json({ detached: result.getValue() });
        } catch (e) {
            return next(e);
        }
    };
}
