/**
 * IncidentsMap
 * Transforms Incidents between Domain, DTO, and Persistence.
 * Uses an embedded IncidentTypes object for snapshotting.
 */

import { Mapper } from "../core/infra/Mapper";
import { Incidents } from "../domain/Incidents/Incidents";
import { IIncidentDTO } from "../dto/IIncidentDTO";
import { IncidentTypesMap } from "./IncidentTypesMap";
import { UniqueEntityID } from "../core/domain/UniqueEntityID";

export class IncidentsMap extends Mapper<Incidents> {
    public static toDTO(incident: Incidents): IIncidentDTO {
        return {
            id: incident.id.toString(),
            incidentType: incident.incidentType ? IncidentTypesMap.toDTO(incident.incidentType) : undefined,
            incidentTypeId: incident.incidentTypeId,

            startTime: incident.startTime.toISOString(),
            endTime: incident.endTime ? incident.endTime.toISOString() : undefined,

            description: incident.description,
            createdBy: incident.createdBy,

            scope: String(incident.scope),
            affectedVveIds: incident.affectedVveIds,

            upcomingFrom: (incident as any).props?.upcomingFrom ? (incident as any).props.upcomingFrom.toISOString() : undefined,
            upcomingTo: (incident as any).props?.upcomingTo ? (incident as any).props.upcomingTo.toISOString() : undefined,

            status: String(incident.status),
            durationMinutes: incident.durationMinutes ?? undefined
        };
    }

    public static toDomain(raw: any): Incidents {
        const incidentType = raw.incidentType ? IncidentTypesMap.toDomain(raw.incidentType) : null;

        const incident = Incidents.create(
            {
                incidentTypeId: raw.incidentTypeId || raw.incidentType?.code || raw.incidentType?.domainId || raw.incidentType?.id,
                incidentType: incidentType,

                startTime: new Date(raw.startTime),
                endTime: raw.endTime ? new Date(raw.endTime) : undefined,

                description: raw.description,
                createdBy: raw.createdBy,

                scope: raw.scope,
                affectedVveIds: raw.affectedVveIds ?? [],

                upcomingFrom: raw.upcomingFrom ? new Date(raw.upcomingFrom) : undefined,
                upcomingTo: raw.upcomingTo ? new Date(raw.upcomingTo) : undefined,
                
                status: raw.status,
                durationMinutes: raw.durationMinutes ?? undefined
            },
            new UniqueEntityID(raw.domainId || raw._id)
        );

        return incident ? incident : null;
    }

    public static toPersistence(incident: Incidents): any {
        const upcomingFrom = (incident as any).props?.upcomingFrom;
        const upcomingTo = (incident as any).props?.upcomingTo;

        return {
            domainId: incident.id.toString(),
            
            incidentTypeId: incident.incidentTypeId,
            incidentType: incident.incidentType ? IncidentTypesMap.toPersistence(incident.incidentType) : undefined,
            
            startTime: incident.startTime,
            endTime: incident.endTime ?? undefined,
            
            description: incident.description,
            createdBy: incident.createdBy,
            
            scope: String(incident.scope),
            affectedVveIds: incident.affectedVveIds,
            
            upcomingFrom: upcomingFrom ?? undefined,
            upcomingTo: upcomingTo ?? undefined,
            
            status: String(incident.status),
            durationMinutes: incident.durationMinutes ?? undefined
        };
    }
}
