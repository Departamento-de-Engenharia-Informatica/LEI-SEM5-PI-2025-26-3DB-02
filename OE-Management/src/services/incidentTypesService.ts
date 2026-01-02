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

    private normalizeId(dto: any): string {
        return (dto?.id ?? dto?.code ?? "").toString().trim();
    }

    public async createType(dto: IIncidentTypeDTO): Promise<Result<IIncidentTypeDTO>> {
        try {
            if (!dto) return Result.fail<IIncidentTypeDTO>("Incident type payload is required.");

            const rawId = this.normalizeId(dto);
            if (!rawId) return Result.fail<IIncidentTypeDTO>("Incident type id is required.");

            if (!dto.name || dto.name.trim().length < 3) {
                return Result.fail<IIncidentTypeDTO>("Incident type name is too short.");
            }

            if (!dto.description || dto.description.trim().length === 0) {
                return Result.fail<IIncidentTypeDTO>("Incident type description is required.");
            }

            const allowedSev = Object.values(IncidentsSeverity);
            const sev = String(dto.severity ?? "").trim();
            if (!allowedSev.includes(sev as any)) {
                return Result.fail<IIncidentTypeDTO>(`Invalid severity '${sev}'. Allowed: ${allowedSev.join(", ")}`);
            }

            const idObj = IncidentsTypeId.create(rawId);
            const codeValue = idObj.value;

            const existing = await this.typeRepo.findByCode(codeValue);
            if (existing) return Result.fail<IIncidentTypeDTO>("Incident type code already exists");

            const typeOrError = IncidentTypes.create(
                {
                    name: dto.name.trim(),
                    description: dto.description.trim(),
                    severity: sev as any,
                    parentTypeCode: dto.parentTypeId ?? null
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

    public async listAll(filters?: { parentTypeCode?: string; severity?: string; name?: string; }): Promise<Result<IIncidentTypeDTO[]>> {
        try {
            const items = filters
                ? await this.typeRepo.findAllWithFilters(filters)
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

            const finalName = (dto?.name ?? existing.name) as any;
            const finalDesc = (dto?.description ?? existing.description) as any;
            const finalSeverity = String(dto?.severity ?? existing.severity).trim() as any;
            const finalParent = dto?.parentTypeId ?? existing.parentTypeCode ?? null;

            const allowedSev = Object.values(IncidentsSeverity);
            if (!allowedSev.includes(finalSeverity)) {
                return Result.fail<IIncidentTypeDTO>(`Invalid severity '${finalSeverity}'. Allowed: ${allowedSev.join(", ")}`);
            }

            const idObj = IncidentsTypeId.create(raw);

            const updatedOrError = IncidentTypes.create(
                {
                    name: finalName,
                    description: finalDesc,
                    severity: finalSeverity,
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
