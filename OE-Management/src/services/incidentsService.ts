/**
 * IncidentsService
 *
 * Application service responsible for Incidents use cases.
 * Coordinates:
 * - Incidents repository
 * - IncidentTypes repository (only to validate incidentTypeId exists)
 * - VVE repository (optional, for vesselName resolution)
 */

import { Service, Container } from "typedi";
import { Result } from "../core/logic/Result";
import { IIncidentsService } from "./IServices/IIncidentsService";
import { IIncidentsRepo } from "../repos/IRepos/IIncidentsRepo";
import { IIncidentTypesRepo } from "../repos/IRepos/IIncidentTypesRepo";
import { IVVERepo } from "../repos/IRepos/IVVERepo";
import { Incidents } from "../domain/Incidents/Incidents";
import { IncidentsMap } from "../mappers/IncidentsMap";
import { IIncidentDTO } from "../dto/IIncidentDTO";
import { IncidentsStatus } from "../domain/Incidents/IncidentsStatus";
import { IncidentsScope } from "../domain/Incidents/IncidentsScope";
import { UniqueEntityID } from "../core/domain/UniqueEntityID";
import config from "../config";

@Service({ name: config.services.incidents.name })
export default class IncidentsService implements IIncidentsService {
    constructor() {}

    private get incidentsRepo(): IIncidentsRepo {
        return Container.get(config.repos.incidents.name);
    }

    private get typesRepo(): IIncidentTypesRepo {
        return Container.get(config.repos.incidentTypes.name);
    }

    private get vveRepo(): IVVERepo {
        return Container.get(config.repos.vve.name);
    }

    private isValidEnumValue<T extends Record<string, any>>(e: T, value: unknown): boolean {
        return typeof value === "string" && Object.values(e).includes(value);
    }

    private parseOptionalDate(raw: unknown): Date | null {
        if (raw === undefined || raw === null || raw === "") return null;

        const d = new Date(raw as any);
        if (Number.isNaN(d.getTime())) return null;

        return d;
    }

    /* ------------------------------------------------------------------ */
    /* CREATE                                                             */
    /* ------------------------------------------------------------------ */

    public recordIncident = async (dto: IIncidentDTO): Promise<Result<IIncidentDTO>> => {
        if (!dto) return Result.fail("Incident payload is required");

        const id = String(dto.id ?? "").trim();
        if (!id) return Result.fail("id is required");

        const alreadyExists = await this.incidentsRepo.existsById(id);
        if (alreadyExists) return Result.fail("Incident id already exists");

        const incidentTypeId = String(dto.incidentTypeId ?? "").trim();
        if (!incidentTypeId) return Result.fail("incidentTypeId is required");

        const typeExists = await this.typesRepo.findByCode(incidentTypeId);
        if (!typeExists) return Result.fail("Incident type not found");

        if (!this.isValidEnumValue(IncidentsScope, dto.scope)) {
            return Result.fail(`Invalid scope '${dto.scope}'`);
        }

        if (!this.isValidEnumValue(IncidentsStatus, dto.status)) {
            return Result.fail(`Invalid status '${dto.status}'`);
        }

        const incident = Incidents.create(
            {
                incidentTypeId,
                startTime: new Date(dto.startTime as any),
                endTime: this.parseOptionalDate(dto.endTime),
                description: dto.description,
                createdBy: dto.createdBy,
                scope: dto.scope as IncidentsScope,
                affectedVveIds: dto.affectedVveIds ?? [],
                upcomingFrom: this.parseOptionalDate(dto.upcomingFrom),
                upcomingTo: this.parseOptionalDate(dto.upcomingTo),
                status: dto.status as IncidentsStatus
            },
            new UniqueEntityID(id)
        );

        if (!incident) {
            return Result.fail("Invalid incident data");
        }

        const saved = await this.incidentsRepo.save(incident);
        return Result.ok(IncidentsMap.toDTO(saved));
    };

    /* ------------------------------------------------------------------ */
    /* LIST                                                               */
    /* ------------------------------------------------------------------ */

    public async listIncidents(filters: any): Promise<Result<IIncidentDTO[]>> {
        const repoFilters: any = {};

        if (filters?.incidentTypeId) repoFilters.incidentTypeId = String(filters.incidentTypeId).trim();
        if (filters?.createdBy) repoFilters.createdBy = String(filters.createdBy).trim();

        if (filters?.status) {
            if (!this.isValidEnumValue(IncidentsStatus, filters.status)) {
                return Result.fail(`Invalid status '${filters.status}'`);
            }
            repoFilters.status = filters.status;
        }

        if (filters?.scope) {
            if (!this.isValidEnumValue(IncidentsScope, filters.scope)) {
                return Result.fail(`Invalid scope '${filters.scope}'`);
            }
            repoFilters.scope = filters.scope;
        }

        if (filters?.dateFrom) repoFilters.dateFrom = new Date(filters.dateFrom);
        if (filters?.dateTo) repoFilters.dateTo = new Date(filters.dateTo);

        if (filters?.vesselName) {
            const vesselName = String(filters.vesselName).toLowerCase().trim();
            const vves = await this.vveRepo.findAll();

            const vveIds = vves
                .filter(v => String((v as any).props?.vesselId ?? "").toLowerCase() === vesselName)
                .map(v => v.id.toString());

            if (vveIds.length === 0) return Result.ok([]);
            repoFilters.vveIds = vveIds;
        }

        const incidents = await this.incidentsRepo.findAllWithFilters(repoFilters);
        return Result.ok(incidents.map(IncidentsMap.toDTO));
    }

    /* ------------------------------------------------------------------ */
    /* UPDATE                                                             */
    /* ------------------------------------------------------------------ */

    public updateIncident = async (dto: IIncidentDTO): Promise<Result<IIncidentDTO>> => {
        const id = String(dto.id ?? "").trim();
        if (!id) return Result.fail("Incident id is required");

        const existing = await this.incidentsRepo.findById(id);
        if (!existing) return Result.fail("Incident not found");

        if (dto.incidentTypeId && dto.incidentTypeId !== existing.incidentTypeId) {
            const typeExists = await this.typesRepo.findByCode(dto.incidentTypeId);
            if (!typeExists) return Result.fail("Incident type not found");
        }

        const updated = Incidents.create(
            {
                incidentTypeId: dto.incidentTypeId ?? existing.incidentTypeId,
                startTime: dto.startTime ? new Date(dto.startTime as any) : existing.startTime,
                endTime: dto.endTime !== undefined ? this.parseOptionalDate(dto.endTime) : existing.endTime,
                description: dto.description ?? existing.description,
                createdBy: existing.createdBy,
                scope: (dto.scope ?? existing.scope) as IncidentsScope,
                affectedVveIds: dto.affectedVveIds ?? existing.affectedVveIds,
                upcomingFrom: dto.upcomingFrom !== undefined ? this.parseOptionalDate(dto.upcomingFrom) : undefined,
                upcomingTo: dto.upcomingTo !== undefined ? this.parseOptionalDate(dto.upcomingTo) : undefined,
                status: (dto.status ?? existing.status) as IncidentsStatus
            },
            existing.id
        );

        if (!updated) {
            return Result.fail("Invalid update data");
        }

        const saved = await this.incidentsRepo.save(updated);
        return Result.ok(IncidentsMap.toDTO(saved));
    };

    /* ------------------------------------------------------------------ */
    /* ATTACH / DETACH                                                    */
    /* ------------------------------------------------------------------ */

    public attachVve = async (incidentId: string, vveId: string): Promise<Result<boolean>> => {
        if (!incidentId || !vveId) return Result.fail("incidentId and vveId are required");

        const exists = await this.incidentsRepo.existsById(incidentId);
        if (!exists) return Result.fail("Incident not found");

        return Result.ok(await this.incidentsRepo.attachVve(incidentId, vveId));
    };

    public detachVve = async (incidentId: string, vveId: string): Promise<Result<boolean>> => {
        if (!incidentId || !vveId) return Result.fail("incidentId and vveId are required");

        const exists = await this.incidentsRepo.existsById(incidentId);
        if (!exists) return Result.fail("Incident not found");

        return Result.ok(await this.incidentsRepo.detachVve(incidentId, vveId));
    };
}

