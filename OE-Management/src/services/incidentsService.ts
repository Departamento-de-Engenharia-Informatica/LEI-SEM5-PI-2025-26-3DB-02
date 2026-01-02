/**
 * IncidentsService
 *
 * Application service responsible for Incidents use cases.
 * Coordinates:
 * - Incidents repository
 * - IncidentTypes repository (to embed snapshot and severity)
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

    private parseOptionalDate(raw: unknown, fieldName: string): Result<Date | null> {
        if (raw === undefined || raw === null || raw === "") return Result.ok<Date | null>(null);

        const d = new Date(raw as any);
        if (Number.isNaN(d.getTime())) return Result.fail<Date | null>(`Invalid ${fieldName}`);

        return Result.ok<Date | null>(d);
    }

    /**
     * Helper to support both styles of domain factory:
     * - Result style: Incidents.create(...) returns Result<Incidents>
     * - Direct style: Incidents.create(...) returns Incidents | null
     */
    private unwrapCreateResult(maybe: any): Result<Incidents> {
        if (maybe && typeof maybe === "object" && "isFailure" in maybe && typeof maybe.getValue === "function") {
            if (maybe.isFailure) return Result.fail<Incidents>((maybe as any).errorValue ?? (maybe as any).error);
            return Result.ok<Incidents>(maybe.getValue());
        }

        if (!maybe) return Result.fail<Incidents>("Invalid incident payload");
        return Result.ok<Incidents>(maybe as Incidents);
    }

    public recordIncident = async (dto: IIncidentDTO): Promise<Result<IIncidentDTO>> => {
        try {
            if (!dto) return Result.fail<IIncidentDTO>("Incident payload is required");

            const incidentTypeId = dto.incidentTypeId?.trim();

            if (!incidentTypeId) return Result.fail<IIncidentDTO>("incidentTypeId is required");

            const allTypes = await this.typesRepo.findAll();
            const type = await this.typesRepo.findByCode(incidentTypeId);

            if (!type) return Result.fail<IIncidentDTO>("Incident type not found");
            const start = new Date(dto.startTime as any);
            if (Number.isNaN(start.getTime())) return Result.fail<IIncidentDTO>("Invalid startTime");

            const endRes = this.parseOptionalDate(dto.endTime, "endTime");
            if (endRes.isFailure) return Result.fail<IIncidentDTO>((endRes as any).errorValue ?? (endRes as any).error);
            const end = endRes.getValue();

            const upcomingFromRes = this.parseOptionalDate(dto.upcomingFrom, "upcomingFrom");
            if (upcomingFromRes.isFailure) return Result.fail<IIncidentDTO>((upcomingFromRes as any).errorValue ?? (upcomingFromRes as any).error);
            const upcomingFrom = upcomingFromRes.getValue();

            const upcomingToRes = this.parseOptionalDate(dto.upcomingTo, "upcomingTo");
            if (upcomingToRes.isFailure) return Result.fail<IIncidentDTO>((upcomingToRes as any).errorValue ?? (upcomingToRes as any).error);
            const upcomingTo = upcomingToRes.getValue();

            if (upcomingFrom && upcomingTo && upcomingFrom > upcomingTo) {
                return Result.fail<IIncidentDTO>("upcomingFrom cannot be after upcomingTo");
            }

            if (!this.isValidEnumValue(IncidentsScope, dto.scope)) {
                return Result.fail<IIncidentDTO>(`Invalid scope '${dto.scope}'`);
            }
            if (!this.isValidEnumValue(IncidentsStatus, dto.status)) {
                return Result.fail<IIncidentDTO>(`Invalid status '${dto.status}'`);
            }

            const createdBy = (dto.createdBy ?? "").trim();
            if (!createdBy) return Result.fail<IIncidentDTO>("createdBy is required");

            const incidentCreate = Incidents.create({
                incidentTypeId: type.code.value,
                incidentType: type,
                startTime: start,
                endTime: end,
                description: dto.description,
                createdBy,
                scope: dto.scope as any,
                affectedVveIds: dto.affectedVveIds ?? [],
                upcomingFrom,
                upcomingTo,
                status: dto.status as any
            });

            const incidentOrError = this.unwrapCreateResult(incidentCreate);
            if (incidentOrError.isFailure) {
                return Result.fail<IIncidentDTO>((incidentOrError as any).errorValue ?? (incidentOrError as any).error);
            }

            const saved = await this.incidentsRepo.save(incidentOrError.getValue());

            return Result.ok<IIncidentDTO>(IncidentsMap.toDTO(saved));
        } catch (e) {
            console.error("recordIncident unexpected error:", e);
            throw e;
        }
    };

    public listIncidents = async (filters: any): Promise<Result<IIncidentDTO[]>> => {
        try {
            const query: any = {};

            if (filters?.incidentTypeId) query.incidentTypeId = String(filters.incidentTypeId).trim();
            if (filters?.createdBy) query.createdBy = String(filters.createdBy).trim();

            // Status filter
            if (filters?.status) {
                const raw = String(filters.status).trim();
                const norm = raw.toUpperCase();

                // Accept synonyms coming from UI or older seeds
                const statusMap: Record<string, IncidentsStatus> = {
                    ACTIVE: IncidentsStatus.ACTIVE,
                    RESOLVED: IncidentsStatus.RESOLVED,

                    // legacy or user friendly inputs
                    OPEN: IncidentsStatus.ACTIVE,
                    ONGOING: IncidentsStatus.ACTIVE,
                    IN_PROGRESS: IncidentsStatus.ACTIVE,
                    CLOSED: IncidentsStatus.RESOLVED,
                    DONE: IncidentsStatus.RESOLVED,
                    FINISHED: IncidentsStatus.RESOLVED
                };

                const mapped = statusMap[norm];
                if (!mapped) {
                    return Result.fail<IIncidentDTO[]>(
                        `Invalid status '${raw}'. Allowed: ${Object.values(IncidentsStatus).join(", ")}`
                    );
                }

                query.status = mapped;
            }

            // Scope filter
            if (filters?.scope) {
                const raw = String(filters.scope).trim();
                const norm = raw.toUpperCase();

                // If your enum values are already uppercase strings this will work,
                // otherwise we map similarly to status.
                const scopeValues = Object.values(IncidentsScope).map(v => String(v).toUpperCase());
                if (!scopeValues.includes(norm)) {
                    return Result.fail<IIncidentDTO[]>(
                        `Invalid scope '${raw}'. Allowed: ${Object.values(IncidentsScope).join(", ")}`
                    );
                }

                // keep original enum casing/value
                const mappedScope =
                    (Object.values(IncidentsScope) as any[]).find(v => String(v).toUpperCase() === norm) ?? raw;

                query.scope = mappedScope;
            }

            if (filters?.dateFrom) {
                const df = new Date(filters.dateFrom);
                if (Number.isNaN(df.getTime())) return Result.fail<IIncidentDTO[]>("Invalid dateFrom");
                query.dateFrom = df;
            }

            if (filters?.dateTo) {
                const dt = new Date(filters.dateTo);
                if (Number.isNaN(dt.getTime())) return Result.fail<IIncidentDTO[]>("Invalid dateTo");
                query.dateTo = dt;
            }

            if (filters?.vesselName) {
                const vesselName = String(filters.vesselName).toLowerCase().trim();
                const allVves = await this.vveRepo.findAll();

                const targetVveIds = allVves
                    .filter(v => String((v as any).props?.vesselId ?? "").toLowerCase() === vesselName)
                    .map(v => v.id.toString());

                if (targetVveIds.length === 0) return Result.ok<IIncidentDTO[]>([]);
                query.vveIds = targetVveIds;
            }

            const incidents = await this.incidentsRepo.findAllWithFilters(query);
            let dtos = incidents.map(i => IncidentsMap.toDTO(i));
            
            /*
            // Severity filter is applied after mapping because it's embedded in the DTO incidentType snapshot
            if (filters?.severity) {
                const sev = String(filters.severity).toLowerCase().trim();
                dtos = dtos.filter(d => String(d.incidentTypeId?.severity ?? "").toLowerCase() === sev);
            }*/

            return Result.ok<IIncidentDTO[]>(dtos);
        } catch (e) {
            throw e;
        }
    };


    public updateIncident = async (dto: IIncidentDTO): Promise<Result<IIncidentDTO>> => {
        try {
            if (!dto?.id || dto.id.trim().length === 0) return Result.fail<IIncidentDTO>("Incident id is required");

            const existing = await this.incidentsRepo.findById(dto.id.trim());
            if (!existing) return Result.fail<IIncidentDTO>("Incident not found");

            let type = existing.incidentType ?? null;

            if (dto.incidentTypeId && dto.incidentTypeId.trim() !== existing.incidentTypeId) {
                const foundType = await this.typesRepo.findByCode(dto.incidentTypeId.trim());
                if (!foundType) return Result.fail<IIncidentDTO>("Incident type not found");
                type = foundType;
            }

            const start = dto.startTime ? new Date(dto.startTime as any) : existing.startTime;
            if (Number.isNaN(start.getTime())) return Result.fail<IIncidentDTO>("Invalid startTime");

            const endRes =
                dto.endTime !== undefined ? this.parseOptionalDate(dto.endTime, "endTime") : Result.ok<Date | null>(existing.endTime ?? null);
            if (endRes.isFailure) return Result.fail<IIncidentDTO>((endRes as any).errorValue ?? (endRes as any).error);
            const end = endRes.getValue();

            const upcomingFromRes =
                dto.upcomingFrom !== undefined ? this.parseOptionalDate(dto.upcomingFrom, "upcomingFrom") : Result.ok<Date | null>((existing as any).props?.upcomingFrom ?? null);
            if (upcomingFromRes.isFailure) return Result.fail<IIncidentDTO>((upcomingFromRes as any).errorValue ?? (upcomingFromRes as any).error);
            const upcomingFrom = upcomingFromRes.getValue();

            const upcomingToRes =
                dto.upcomingTo !== undefined ? this.parseOptionalDate(dto.upcomingTo, "upcomingTo") : Result.ok<Date | null>((existing as any).props?.upcomingTo ?? null);
            if (upcomingToRes.isFailure) return Result.fail<IIncidentDTO>((upcomingToRes as any).errorValue ?? (upcomingToRes as any).error);
            const upcomingTo = upcomingToRes.getValue();

            if (upcomingFrom && upcomingTo && upcomingFrom > upcomingTo) {
                return Result.fail<IIncidentDTO>("upcomingFrom cannot be after upcomingTo");
            }

            const finalScope = (dto.scope ?? existing.scope) as any;
            if (!this.isValidEnumValue(IncidentsScope, finalScope)) {
                return Result.fail<IIncidentDTO>(
                    `Invalid scope '${finalScope}'. Allowed: ${Object.values(IncidentsScope).join(", ")}`
                );
            }

            const finalStatus = (dto.status ?? existing.status) as any;
            if (!this.isValidEnumValue(IncidentsStatus, finalStatus)) {
                return Result.fail<IIncidentDTO>(
                    `Invalid status '${finalStatus}'. Allowed: ${Object.values(IncidentsStatus).join(", ")}`
                );
            }

            const incidentUpdate = Incidents.create(
                {
                    incidentTypeId: type ? type.code.value : existing.incidentTypeId,
                    incidentType: type ?? existing.incidentType,
                    startTime: start,
                    endTime: end,
                    description: dto.description ?? existing.description,
                    createdBy: existing.createdBy,
                    scope: finalScope,
                    affectedVveIds: dto.affectedVveIds ?? existing.affectedVveIds,
                    upcomingFrom,
                    upcomingTo,
                    status: finalStatus
                },
                existing.id as any
            );

            const updatedOrError = this.unwrapCreateResult(incidentUpdate);
            if (updatedOrError.isFailure) {
                return Result.fail<IIncidentDTO>((updatedOrError as any).errorValue ?? (updatedOrError as any).error);
            }

            const saved = await this.incidentsRepo.save(updatedOrError.getValue());
            return Result.ok<IIncidentDTO>(IncidentsMap.toDTO(saved));
        } catch (e) {
            throw e;
        }
    };

    public resolveIncident = async (id: string, endTime: string): Promise<Result<IIncidentDTO>> => {
        try {
            if (!id || !id.trim()) return Result.fail<IIncidentDTO>("Incident id is required");

            const existing = await this.incidentsRepo.findById(id.trim());
            if (!existing) return Result.fail<IIncidentDTO>("Incident not found");

            const end = new Date(endTime as any);
            if (Number.isNaN(end.getTime())) return Result.fail<IIncidentDTO>("Invalid endTime");

            const ok = existing.resolve(end);
            if (!ok) return Result.fail<IIncidentDTO>("Cannot resolve incident with given endTime");

            const saved = await this.incidentsRepo.save(existing);
            return Result.ok<IIncidentDTO>(IncidentsMap.toDTO(saved));
        } catch (e) {
            throw e;
        }
    };

    public attachVve = async (incidentId: string, vveId: string): Promise<Result<boolean>> => {
        if (!incidentId || !incidentId.trim() || !vveId || !vveId.trim()) {
            return Result.fail<boolean>("incidentId and vveId are required");
        }

        const ok = await this.incidentsRepo.attachVve(incidentId.trim(), vveId.trim());
        return Result.ok<boolean>(ok);
    };

    public detachVve = async (incidentId: string, vveId: string): Promise<Result<boolean>> => {
        if (!incidentId || !incidentId.trim() || !vveId || !vveId.trim()) {
            return Result.fail<boolean>("incidentId and vveId are required");
        }

        const ok = await this.incidentsRepo.detachVve(incidentId.trim(), vveId.trim());
        return Result.ok<boolean>(ok);
    };
}
