/**
 * IncidentTypesRepo
 *
 * Mongoose-based repository for the IncidentTypes aggregate.
 * This class acts as the persistence adapter responsible for storing and
 * retrieving Incident Type data from MongoDB.
 *
 * Notes:
 * - The business identifier (IncidentTypeCode / code.value) is stored as `domainId`
 * - Mapping between layers is handled by IncidentTypesMap:
 *   - Domain to Persistence via `toPersistence`
 *   - Persistence to Domain via `toDomain`
 */

import { Service, Container } from "typedi";
import { Model, Document } from "mongoose";
import { IIncidentTypesRepo } from "./IRepos/IIncidentTypesRepo";
import { IncidentTypes } from "../domain/Incidents/IncidentsType/IncidentsTypes";
import { IncidentTypesMap } from "../mappers/IncidentTypesMap";
import { IIncidentTypesPersistence } from "../dataschema/IIncidentTypesPersistence";
import { IncidentsTypeId } from "../domain/Incidents/IncidentsType/IncidentsTypeId";
import config from "../config";

@Service({ name: config.repos.incidentTypes.name })
export default class IncidentTypesRepo implements IIncidentTypesRepo {
    constructor() {}

    private get incidentTypesSchema(): Model<IIncidentTypesPersistence & Document> {
        return Container.get("incidentTypesSchema");
    }

    public async exists(type: IncidentTypes): Promise<boolean> {
        const idX = type.code.value;
        const res = await this.incidentTypesSchema.findOne({ domainId: idX });
        return !!res;
    }

    public async save(type: IncidentTypes): Promise<IncidentTypes> {
        try {
            const query = { domainId: type.code.value };
            const raw = IncidentTypesMap.toPersistence(type);

            const doc = await this.incidentTypesSchema.findOne(query);

            if (doc) {
                doc.code = raw.code;
                doc.name = raw.name;
                doc.description = raw.description;
                doc.severity = raw.severity;
                doc.parentTypeCode = raw.parentTypeCode;
                await doc.save();
                return IncidentTypesMap.toDomain(doc);
            } else {
                const created = await this.incidentTypesSchema.create(raw);
                return IncidentTypesMap.toDomain(created);
            }
        } catch (err: any) {
            if (err?.code === 11000) {
                throw new Error("Incident type code already exists");
            }
            throw err;
        }
    }

    public async findByCode(code: string): Promise<IncidentTypes | null> {
        if (!code) return null;
        
        // Always search by domainId
        const record = await this.incidentTypesSchema.findOne({ domainId: code });

        return record ? IncidentTypesMap.toDomain(record) : null;
    }

    public async findAll(): Promise<IncidentTypes[]> {
        const records = await this.incidentTypesSchema.find();
        return records
            .map(r => IncidentTypesMap.toDomain(r))
            .filter(x => x !== null) as IncidentTypes[];
    }

    public async findAllWithFilters(filters: {
        parentTypeCode?: string;
        severity?: string;
        name?: string;
    }): Promise<IncidentTypes[]> {
        const query: any = {};

        if (filters.parentTypeCode) {
            query.parentTypeCode = filters.parentTypeCode;
        }

        if (filters.severity) {
            query.severity = filters.severity;
        }

        if (filters.name) {
            query.name = { $regex: filters.name, $options: "i" };
        }

        const records = await this.incidentTypesSchema.find(query);

        return records
            .map(r => IncidentTypesMap.toDomain(r))
            .filter(x => x !== null) as IncidentTypes[];
    }

    public async deleteByCode(code: string): Promise<boolean> {
        const value = code instanceof IncidentsTypeId ? code.value : code;
        const result = await this.incidentTypesSchema.deleteOne({
            $or: [{ domainId: value }, { code: value }]
        });
        return result.deletedCount === 1;
    }
}
