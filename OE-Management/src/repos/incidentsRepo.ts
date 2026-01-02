/**
 * IncidentsRepo
 *
 * Mongoose-based repository for the Incidents entity.
 * This class is the persistence adapter responsible for storing and retrieving
 * incident data from MongoDB using a Mongoose model.
 *
 * Notes:
 * - The persistence identifier is stored in MongoDB as `domainId`
 * - Mapping between layers is performed by IncidentsMap:
 *   - Domain to Persistence via `toPersistence`
 *   - Persistence to Domain via `toDomain`
 */

import { Service, Container } from "typedi";
import { Model, Document } from "mongoose";
import { IIncidentsRepo } from "./IRepos/IIncidentsRepo";
import { Incidents } from "../domain/Incidents/Incidents";
import { IncidentsId } from "../domain/Incidents/IncidentsId";
import { IncidentsMap } from "../mappers/IncidentsMap";
import { IIncidentsPersistence } from "../dataschema/IIncidentsPersistence";
import config from "../config";

@Service({ name: config.repos.incidents.name })
export default class IncidentsRepo implements IIncidentsRepo {
    constructor() {}

    private get incidentsSchema(): Model<IIncidentsPersistence & Document> {
        return Container.get("incidentsSchema");
    }

    public async exists(incident: Incidents): Promise<boolean> {
        const idX = incident.id.toString();
        const res = await this.incidentsSchema.findOne({ domainId: idX });
        return !!res;
    }

    public async save(incident: Incidents): Promise<Incidents> {
        const query = { domainId: incident.id.toString() };
        const raw = IncidentsMap.toPersistence(incident);

        const doc = await this.incidentsSchema.findOne(query);

        if (doc) {
            doc.incidentTypeId = raw.incidentTypeId;
            doc.incidentType = raw.incidentType;

            doc.startTime = raw.startTime;
            doc.endTime = raw.endTime;

            doc.description = raw.description;
            doc.createdBy = raw.createdBy;

            doc.scope = raw.scope;
            doc.affectedVveIds = raw.affectedVveIds;

            doc.upcomingFrom = raw.upcomingFrom;
            doc.upcomingTo = raw.upcomingTo;

            doc.status = raw.status;
            doc.durationMinutes = raw.durationMinutes;

            await doc.save();
            return IncidentsMap.toDomain(doc);
        } else {
            const created = await this.incidentsSchema.create(raw);
            return IncidentsMap.toDomain(created);
        }
    }

    public async findById(id: IncidentsId | string): Promise<Incidents | null> {
        const domainId = id instanceof IncidentsId ? id.value : id;
        const record = await this.incidentsSchema.findOne({ domainId });
        return record ? IncidentsMap.toDomain(record) : null;
    }

    public async findAll(): Promise<Incidents[]> {
        const records = await this.incidentsSchema.find({});
        return records.map(r => IncidentsMap.toDomain(r));
    }

    public async findActive(): Promise<Incidents[]> {
        const records = await this.incidentsSchema.find({ status: "ACTIVE" });
        return records.map(r => IncidentsMap.toDomain(r));
    }

    public async findAllWithFilters(filters: {
        vesselId?: string;
        incidentTypeId?: string;
        status?: string;
        scope?: string;
        dateFrom?: Date;
        dateTo?: Date;
        createdBy?: string;
    }): Promise<Incidents[]> {
        const query: any = {};

        if (filters.incidentTypeId) query.incidentTypeId = filters.incidentTypeId;
        if (filters.status) query.status = filters.status;
        if (filters.scope) query.scope = filters.scope;
        if (filters.createdBy) query.createdBy = filters.createdBy;

        if (filters.dateFrom || filters.dateTo) {
            query.startTime = {};
            if (filters.dateFrom) query.startTime.$gte = filters.dateFrom;
            if (filters.dateTo) query.startTime.$lte = filters.dateTo;
        }

        // vesselId is not part of the incident persistence by default.
        // If you want this filter, you must either:
        // - store vesselId inside incident documents, or
        // - resolve vesselId -> vveIds externally and pass vveIds as filter.
        if (filters.vesselId) {
            // Keep placeholder behavior, do not apply unless your schema contains vesselId.
            query.vesselId = filters.vesselId;
        }

        const records = await this.incidentsSchema.find(query);
        return records.map(r => IncidentsMap.toDomain(r));
    }

    public async attachVve(incidentId: IncidentsId | string, vveId: string): Promise<boolean> {
        const domainId = incidentId instanceof IncidentsId ? incidentId.value : incidentId;

        const result = await this.incidentsSchema.updateOne(
            { domainId },
            { $addToSet: { affectedVveIds: vveId } }
        );

        return (result as any).modifiedCount > 0;
    }

    public async detachVve(incidentId: IncidentsId | string, vveId: string): Promise<boolean> {
        const domainId = incidentId instanceof IncidentsId ? incidentId.value : incidentId;

        const result = await this.incidentsSchema.updateOne(
            { domainId },
            { $pull: { affectedVveIds: vveId } }
        );

        return (result as any).modifiedCount > 0;
    }
}
