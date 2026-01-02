/**
 * IncidentsRepo
 *
 * Mongoose-based repository for the Incidents entity.
 * Persistence identifier is stored in MongoDB as `domainId`.
 * Mapping between layers is performed by IncidentsMap:
 * - Domain to Persistence via `toPersistence`
 * - Persistence to Domain via `toDomain`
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

    /**
     * Checks existence by a raw id string or IncidentsId.
     * Use this in services to enforce:
     * - POST: 409 if already exists
     * - PUT/PATCH: 404 if not found
     */
    public async existsById(id: IncidentsId | string): Promise<boolean> {
        const domainId = (id instanceof IncidentsId ? id.value : id)?.toString().trim();
        if (!domainId) return false;

        const res = await this.incidentsSchema.exists({ domainId });
        return !!res;
    }

    /**
     * Legacy signature, kept for compatibility.
     * Prefer existsById in services.
     */
    public async exists(incident: Incidents): Promise<boolean> {
        const domainId = incident?.id?.toString().trim();
        if (!domainId) return false;

        const res = await this.incidentsSchema.exists({ domainId });
        return !!res;
    }

    /**
     * Upsert save:
     * - If domainId exists, updates the document
     * - Otherwise, creates a new document
     *
     * This is fine as long as the service enforces the create vs update rules.
     */
    public async save(incident: Incidents): Promise<Incidents> {
        const domainId = incident?.id?.toString().trim();
        if (!domainId) throw new Error("Cannot save Incident without a valid domain id");

        const raw = IncidentsMap.toPersistence(incident);

        // Ensure persistence id is consistent
        raw.domainId = domainId;

        const doc = await this.incidentsSchema.findOne({ domainId });

        if (doc) {
            doc.incidentTypeId = raw.incidentTypeId;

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
        }

        const created = await this.incidentsSchema.create(raw);
        return IncidentsMap.toDomain(created);
    }

    public async findById(id: IncidentsId | string): Promise<Incidents | null> {
        const domainId = (id instanceof IncidentsId ? id.value : id)?.toString().trim();
        if (!domainId) return null;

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
        vveIds?: string[];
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

        // Filter by vessel via vveIds (resolved in service layer)
        if (Array.isArray(filters.vveIds) && filters.vveIds.length > 0) {
            query.affectedVveIds = { $in: filters.vveIds };
        }

        const records = await this.incidentsSchema.find(query);
        return records.map(r => IncidentsMap.toDomain(r));
    }

    public async attachVve(incidentId: IncidentsId | string, vveId: string): Promise<boolean> {
        const domainId = (incidentId instanceof IncidentsId ? incidentId.value : incidentId)?.toString().trim();
        const vve = (vveId ?? "").trim();
        if (!domainId || !vve) return false;

        const result = await this.incidentsSchema.updateOne(
            { domainId },
            { $addToSet: { affectedVveIds: vve } }
        );

        return (result as any).modifiedCount > 0;
    }

    public async detachVve(incidentId: IncidentsId | string, vveId: string): Promise<boolean> {
        const domainId = (incidentId instanceof IncidentsId ? incidentId.value : incidentId)?.toString().trim();
        const vve = (vveId ?? "").trim();
        if (!domainId || !vve) return false;

        const result = await this.incidentsSchema.updateOne(
            { domainId },
            { $pull: { affectedVveIds: vve } }
        );

        return (result as any).modifiedCount > 0;
    }
}
