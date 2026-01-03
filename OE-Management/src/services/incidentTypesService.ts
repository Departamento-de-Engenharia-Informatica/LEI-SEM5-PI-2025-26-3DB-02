/**
 * IncidentTypesService
 *
 * Application service responsible for managing Incident Types.
 * Coordinates:
 * - API layer (DTOs)
 * - Domain model (IncidentTypes, IncidentsTypeId)
 * - Persistence layer (IIncidentTypesRepo)
 */

import { Service, Container } from "typedi";
import { Result } from "../core/logic/Result";
import { IIncidentTypesService } from "./IServices/IIncidentTypesService";
import { IIncidentTypesRepo } from "../repos/IRepos/IIncidentTypesRepo";
import { IncidentTypes } from "../domain/Incidents/IncidentsType/IncidentsTypes";
import { IncidentsTypeId } from "../domain/Incidents/IncidentsType/IncidentsTypeId";
import { IncidentsSeverity } from "../domain/Incidents/IncidentsType/IncidentsSeverity";
import { IncidentTypesMap } from "../mappers/IncidentTypesMap";
import { IIncidentTypeDTO } from "../dto/IIncidentTypeDTO";
import config from "../config";

@Service({ name: config.services.incidentTypes.name })
export default class IncidentTypesService implements IIncidentTypesService {
    constructor() {}

    private get typeRepo(): IIncidentTypesRepo {
        return Container.get(config.repos.incidentTypes.name);
    }

    /**
     * Supports both styles coming from API:
     * - { id: "T-INC0001", ... }
     * - { code: "T-INC0001", ... }
     */
    private normalizeId(dto: any): string {
        return (dto?.id ?? dto?.code ?? "").toString().trim();
    }

    /**
     * DTO uses parentTypeCode (not parentTypeId).
     */
    private normalizeParent(dto: any): string | null {
        const raw = (dto?.parentTypeCode ?? "").toString().trim();
        return raw.length > 0 ? raw : null;
    }

    private normalizeName(dto: any): string {
        return (dto?.name ?? "").toString().trim();
    }

    private normalizeDescription(dto: any): string {
        return (dto?.description ?? "").toString().trim();
    }

    private normalizeSeverity(dto: any): string {
        return (dto?.severity ?? "").toString().trim().toUpperCase();
    }

    public async createType(dto: IIncidentTypeDTO): Promise<Result<IIncidentTypeDTO>> {
        try {
            if (!dto) return Result.fail<IIncidentTypeDTO>("Incident type payload is required.");

            const rawId = this.normalizeId(dto);
            if (!rawId) return Result.fail<IIncidentTypeDTO>("Incident type id is required.");

            const name = this.normalizeName(dto);
            if (!name || name.length < 3) {
                return Result.fail<IIncidentTypeDTO>("Incident type name is too short.");
            }

            const description = this.normalizeDescription(dto);
            if (!description) {
                return Result.fail<IIncidentTypeDTO>("Incident type description is required.");
            }

            const allowedSev = Object.values(IncidentsSeverity);
            const severity = this.normalizeSeverity(dto);
            if (!allowedSev.includes(severity as any)) {
                return Result.fail<IIncidentTypeDTO>(`Invalid severity '${severity}'. Allowed: ${allowedSev.join(", ")}`);
            }

            const parentTypeCode = this.normalizeParent(dto);

            // --- FIXED: unwrap the Result from IncidentsTypeId.create() ---
            const idResult = IncidentsTypeId.create(rawId);
            if (idResult.isFailure) {
                return Result.fail<IIncidentTypeDTO>(idResult.errorValue());
            }
            const idObj = idResult.getValue(); // <-- this is now a proper IncidentsTypeId

            const existing = await this.typeRepo.findByCode(idObj.value);
            if (existing) return Result.fail<IIncidentTypeDTO>("Incident type code already exists");

            const typeOrError = IncidentTypes.create(
                {
                    name,
                    description,
                    severity: severity as any,
                    parentTypeCode
                },
                idObj
            );

            if ((typeOrError as any).isFailure) {
                return Result.fail<IIncidentTypeDTO>(
                    (typeOrError as any).errorValue?.() ?? (typeOrError as any).errorValue ?? "Failed to create incident type"
                );
            }

            const agg = (typeOrError as any).getValue ? (typeOrError as any).getValue() : typeOrError;
            const saved = await this.typeRepo.save(agg);

            return Result.ok<IIncidentTypeDTO>(IncidentTypesMap.toDTO(saved));
        } catch (e) {
            throw e;
        }
    }


    public async listAll(filters?: { parentTypeCode?: string; severity?: string; name?: string }): Promise<Result<IIncidentTypeDTO[]>> {
        try {
            const f = filters ?? {};

            const norm = {
                parentTypeCode: (f.parentTypeCode ?? "").toString().trim() || undefined,
                severity: (f.severity ?? "").toString().trim().toUpperCase() || undefined,
                name: (f.name ?? "").toString().trim() || undefined
            };

            const hasAnyFilter = !!(norm.parentTypeCode || norm.severity || norm.name);

            const items = hasAnyFilter
                ? await this.typeRepo.findAllWithFilters(norm)
                : await this.typeRepo.findAll();

            const dtos = (items || []).map(t => IncidentTypesMap.toDTO(t));
            return Result.ok<IIncidentTypeDTO[]>(dtos);
        } catch (e) {
            throw e;
        }
    }

    public async getByCode(code: string): Promise<Result<IIncidentTypeDTO>> {
        try {
            const raw = (code ?? "").toString().trim();
            if (!raw) return Result.fail<IIncidentTypeDTO>("Incident type code is required");

            const found = await this.typeRepo.findByCode(raw);
            if (!found) return Result.fail<IIncidentTypeDTO>("Incident type not found");

            return Result.ok<IIncidentTypeDTO>(IncidentTypesMap.toDTO(found));
        } catch (e) {
            throw e;
        }
    }

    public async updateType(code: string, dto: IIncidentTypeDTO): Promise<Result<IIncidentTypeDTO>> {
        try {
            const raw = (code ?? "").toString().trim();
            if (!raw) return Result.fail<IIncidentTypeDTO>("Incident type code is required");

            const existing = await this.typeRepo.findByCode(raw);
            if (!existing) return Result.fail<IIncidentTypeDTO>("Incident type not found");

            const finalName = (dto?.name !== undefined ? this.normalizeName(dto) : existing.name) as any;
            const finalDesc = (dto?.description !== undefined ? this.normalizeDescription(dto) : existing.description) as any;

            const finalSeverityRaw =
                dto?.severity !== undefined ? this.normalizeSeverity(dto) : String(existing.severity).trim().toUpperCase();

            const allowedSev = Object.values(IncidentsSeverity);
            if (!allowedSev.includes(finalSeverityRaw as any)) {
                return Result.fail<IIncidentTypeDTO>(`Invalid severity '${finalSeverityRaw}'. Allowed: ${allowedSev.join(", ")}`);
            }

            const finalParent =
                (dto as any)?.parentTypeCode !== undefined ? this.normalizeParent(dto) : (existing.parentTypeCode ?? null);

            const idObj = IncidentsTypeId.create(raw);

            const updatedOrError = IncidentTypes.create(
                {
                    name: finalName,
                    description: finalDesc,
                    severity: finalSeverityRaw as any,
                    parentTypeCode: finalParent
                },
                idObj
            );

            if ((updatedOrError as any).isFailure) {
                return Result.fail<IIncidentTypeDTO>(
                    (updatedOrError as any).errorValue?.() ?? (updatedOrError as any).errorValue ?? "Failed to update incident type"
                );
            }

            const agg = (updatedOrError as any).getValue ? (updatedOrError as any).getValue() : updatedOrError;
            const saved = await this.typeRepo.save(agg);

            return Result.ok<IIncidentTypeDTO>(IncidentTypesMap.toDTO(saved));
        } catch (e) {
            throw e;
        }
    }

    public async deleteType(code: string): Promise<Result<void>> {
        try {
            const raw = (code ?? "").toString().trim();
            if (!raw) return Result.fail<void>("Incident type code is required");

            const deleted = await this.typeRepo.deleteByCode(raw);
            if (!deleted) return Result.fail<void>("Incident type not found");

            return Result.ok<void>();
        } catch (e) {
            throw e;
        }
    }
}
