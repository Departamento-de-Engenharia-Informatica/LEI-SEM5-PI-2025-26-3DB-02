/**
 * IncidentsMap
 * Transforms Incidents between Domain, DTO, and Persistence.
 * Stores only incidentTypeId (no embedded IncidentTypes snapshot).
 */

import { Mapper } from "../core/infra/Mapper";
import { Incidents } from "../domain/Incidents/Incidents";
import { IIncidentDTO } from "../dto/IIncidentDTO";
import { UniqueEntityID } from "../core/domain/UniqueEntityID";

export class IncidentsMap extends Mapper<Incidents> {
    public static toDTO(incident: Incidents): IIncidentDTO {
        const anyIncident = incident as any;

        return {
            id: incident.id.toString(),
            incidentTypeId: incident.incidentTypeId,

            startTime: incident.startTime.toISOString(),
            endTime: incident.endTime ? incident.endTime.toISOString() : undefined,

            description: incident.description,
            createdBy: incident.createdBy,

            scope: String(incident.scope),
            affectedVveIds: incident.affectedVveIds,

            upcomingFrom: anyIncident?.props?.upcomingFrom
                ? anyIncident.props.upcomingFrom.toISOString()
                : undefined,
            upcomingTo: anyIncident?.props?.upcomingTo
                ? anyIncident.props.upcomingTo.toISOString()
                : undefined,

            status: String(incident.status),
            durationMinutes: incident.durationMinutes ?? undefined
        };
    }

    public static toDomain(raw: any): Incidents {
        const incidentTypeId =
            String(
                raw?.incidentTypeId ??
                raw?.incidentType?.code ??
                raw?.incidentType?.domainId ??
                raw?.incidentType?.id ??
                ""
            ).trim();

        const start = raw?.startTime ? new Date(raw.startTime) : null;
        const end = raw?.endTime ? new Date(raw.endTime) : undefined;

        const upcomingFrom = raw?.upcomingFrom ? new Date(raw.upcomingFrom) : undefined;
        const upcomingTo = raw?.upcomingTo ? new Date(raw.upcomingTo) : undefined;

        const idValue = raw?.domainId || raw?._id;
        const uid = idValue ? new UniqueEntityID(String(idValue)) : undefined;

        const incident = Incidents.create(
            {
                incidentTypeId,

                startTime: start as any,
                endTime: end,

                description: raw?.description,
                createdBy: raw?.createdBy,

                scope: raw?.scope,
                affectedVveIds: raw?.affectedVveIds ?? [],

                upcomingFrom,
                upcomingTo,

                status: raw?.status,
                durationMinutes: raw?.durationMinutes ?? undefined
            },
            uid as any
        );

        return incident ? incident : null;
    }

    public static toPersistence(incident: Incidents): any {
        const anyIncident = incident as any;
        const upcomingFrom = anyIncident?.props?.upcomingFrom ?? undefined;
        const upcomingTo = anyIncident?.props?.upcomingTo ?? undefined;

        return {
            domainId: incident.id.toString(),

            incidentTypeId: incident.incidentTypeId,

            startTime: incident.startTime,
            endTime: incident.endTime ?? null,

            description: incident.description,
            createdBy: incident.createdBy,

            scope: String(incident.scope),
            affectedVveIds: incident.affectedVveIds,

            upcomingFrom: upcomingFrom ?? null,
            upcomingTo: upcomingTo ?? null,

            status: String(incident.status),
            durationMinutes: incident.durationMinutes ?? null
        };
    }
}
