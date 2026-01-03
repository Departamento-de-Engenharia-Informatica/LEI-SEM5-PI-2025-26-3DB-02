/**
 * IncidentsService
 *
 * Application service responsible for Incidents use cases.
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

    private computeDurationMinutes(start: Date, end: Date): number {
        const ms = end.getTime() - start.getTime();
        if (ms <= 0) return 0;
        return Math.floor(ms / 60000);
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

        const start = new Date(dto.startTime as any);
        if (Number.isNaN(start.getTime())) return Result.fail("Invalid startTime");

        const end = this.parseOptionalDate(dto.endTime);

        const incident = Incidents.create(
            {
                incidentTypeId,
                startTime: start,
                endTime: end,
                description: dto.description,
                createdBy: dto.createdBy,
                scope: dto.scope as IncidentsScope,
                affectedVveIds: dto.affectedVveIds ?? [],
                upcomingFrom: this.parseOptionalDate(dto.upcomingFrom),
                upcomingTo: this.parseOptionalDate(dto.upcomingTo),
                status: dto.status as IncidentsStatus,
                durationMinutes: end ? this.computeDurationMinutes(start, end) : undefined
            } as any,
            new UniqueEntityID(id)
        );

        if (!incident) {
            return Result.fail("Invalid incident data");
        }

        const saved = await this.incidentsRepo.save(incident);
        return Result.ok(IncidentsMap.toDTO(saved));
    };

    /* ------------------------------------------------------------------ */
    /* READ                                                               */
    /* ------------------------------------------------------------------ */

    public getIncidentById = async (id: string): Promise<Result<IIncidentDTO>> => {
        const safeId = String(id ?? "").trim();
        if (!safeId) return Result.fail("Incident id is required");

        const incident = await this.incidentsRepo.findById(safeId);
        if (!incident) return Result.fail("Incident not found");

        return Result.ok(IncidentsMap.toDTO(incident));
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

        if (dto.incidentTypeId && dto.incidentTypeId !== (existing as any).incidentTypeId) {
            const typeExists = await this.typesRepo.findByCode(dto.incidentTypeId);
            if (!typeExists) return Result.fail("Incident type not found");
        }

        if (dto.scope && !this.isValidEnumValue(IncidentsScope, dto.scope)) {
            return Result.fail(`Invalid scope '${dto.scope}'`);
        }

        if (dto.status && !this.isValidEnumValue(IncidentsStatus, dto.status)) {
            return Result.fail(`Invalid status '${dto.status}'`);
        }

        const startTime = dto.startTime ? new Date(dto.startTime as any) : (existing as any).startTime;
        if (Number.isNaN(startTime.getTime())) return Result.fail("Invalid startTime");

        const endTime =
            dto.endTime !== undefined ? this.parseOptionalDate(dto.endTime) : (existing as any).endTime;

        const durationMinutes = endTime ? this.computeDurationMinutes(startTime, endTime) : undefined;

        const updated = Incidents.create(
            {
                incidentTypeId: dto.incidentTypeId ?? (existing as any).incidentTypeId,
                startTime,
                endTime,
                description: dto.description ?? (existing as any).description,
                createdBy: (existing as any).createdBy,
                scope: (dto.scope ?? (existing as any).scope) as IncidentsScope,
                affectedVveIds: dto.affectedVveIds ?? (existing as any).affectedVveIds,
                upcomingFrom:
                    dto.upcomingFrom !== undefined ? this.parseOptionalDate(dto.upcomingFrom) : (existing as any).upcomingFrom,
                upcomingTo:
                    dto.upcomingTo !== undefined ? this.parseOptionalDate(dto.upcomingTo) : (existing as any).upcomingTo,
                status: (dto.status ?? (existing as any).status) as IncidentsStatus,
                durationMinutes
            } as any,
            (existing as any).id
        );

        if (!updated) return Result.fail("Invalid update data");

        const saved = await this.incidentsRepo.save(updated);
        return Result.ok(IncidentsMap.toDTO(saved));
    };

    /* ------------------------------------------------------------------ */
    /* RESOLVE                                                            */
    /* ------------------------------------------------------------------ */

    public resolveIncident = async (id: string, endTimeIso: string): Promise<Result<IIncidentDTO>> => {
        const safeId = String(id ?? "").trim();
        if (!safeId) return Result.fail("Incident id is required");

        const existing = await this.incidentsRepo.findById(safeId);
        if (!existing) return Result.fail("Incident not found");

        const end = this.parseOptionalDate(endTimeIso);
        if (!end) return Result.fail("Invalid endTime");

        const start = (existing as any).startTime as Date;
        if (!start || Number.isNaN(new Date(start as any).getTime())) return Result.fail("Invalid startTime in incident");

        const durationMinutes = this.computeDurationMinutes(new Date(start as any), end);

        const updated = Incidents.create(
            {
                incidentTypeId: (existing as any).incidentTypeId,
                startTime: new Date(start as any),
                endTime: end,
                description: (existing as any).description,
                createdBy: (existing as any).createdBy,
                scope: (existing as any).scope,
                affectedVveIds: (existing as any).affectedVveIds,
                upcomingFrom: (existing as any).upcomingFrom,
                upcomingTo: (existing as any).upcomingTo,
                status: "RESOLVED",
                durationMinutes
            } as any,
            (existing as any).id
        );

        const saved = await this.incidentsRepo.save(updated);
        return Result.ok(IncidentsMap.toDTO(saved));
    };

    /* ------------------------------------------------------------------ */
    /* DELETE                                                             */
    /* ------------------------------------------------------------------ */

    public deleteIncident = async (id: string): Promise<Result<boolean>> => {
        const safeId = String(id ?? "").trim();
        if (!safeId) return Result.fail("Incident id is required");

        const exists = await this.incidentsRepo.existsById(safeId);
        if (!exists) return Result.fail("Incident not found");

        const deleted = await this.incidentsRepo.deleteById(safeId);
        return Result.ok(deleted);
    };

    /* ------------------------------------------------------------------ */
    /* ATTACH / DETACH                                                    */
    /* ------------------------------------------------------------------ */

    public attachVve = async (incidentId: string, vveId: string): Promise<Result<boolean>> => {
        if (!incidentId || !vveId) return Result.fail("incidentId and vveId are required");

        const existing = await this.incidentsRepo.findById(incidentId);
        if (!existing) return Result.fail("Incident not found");

        if (existing.status === IncidentsStatus.RESOLVED) {
            return Result.fail("Cannot attach VVEs to a resolved incident.");
        }

        const ok = existing.attachVve(vveId);
        if (!ok) return Result.fail("Attach operation rejected by domain rules.");

        await this.incidentsRepo.save(existing);
        return Result.ok(true);
    };


    public detachVve = async (incidentId: string, vveId: string): Promise<Result<boolean>> => {
        if (!incidentId || !vveId) return Result.fail("incidentId and vveId are required");

        const existing = await this.incidentsRepo.findById(incidentId);
        if (!existing) return Result.fail("Incident not found");

        // If SPECIFIC and it would become empty, block it with a clear error
        if (existing.scope === IncidentsScope.SPECIFIC) {
            const next = existing.affectedVveIds.filter(v => v !== vveId);
            if (next.length === 0) {
                return Result.fail("Cannot detach the last VVE from a SPECIFIC incident. Change scope or attach another VVE first.");
            }
        }

        const ok = await this.incidentsRepo.detachVve(incidentId, vveId);
        if (!ok) {
            return Result.fail("Detach was not applied. The VVE may not be attached, or the incident is resolved.");
        }

        return Result.ok(true);
    };

}
