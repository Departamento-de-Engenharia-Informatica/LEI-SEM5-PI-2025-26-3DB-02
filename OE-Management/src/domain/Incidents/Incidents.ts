import { Entity } from "../../core/domain/Entity";
import { UniqueEntityID } from "../../core/domain/UniqueEntityID";
import { IncidentsId } from "./IncidentsId";
import { IncidentsStatus } from "./IncidentsStatus";
import { IncidentTypes } from "../Incidents/IncidentsType/IncidentsTypes";
import { IncidentsScope } from "./IncidentsScope";

/**
 * Properties required to create an Incidents entity.
 * Represents an unexpected event impacting port operations execution.
 */
interface IIncidents {
    incidentTypeId: string;
    
    incidentType?: IncidentTypes | null;

    startTime: Date;
    endTime?: Date | null;

    description: string;
    createdBy: string;

    scope: IncidentsScope;

    affectedVveIds: string[];

    upcomingFrom?: Date | null;
    upcomingTo?: Date | null;

    status: IncidentsStatus;

    durationMinutes?: number | null;
}

/**
 * Entity representing a single Incident record.
 */
export class Incidents extends Entity<IIncidents> {
    get incidentId(): IncidentsId {
        return IncidentsId.create(this.id.toString());
    }

    get incidentTypeId(): string {
        return this.props.incidentTypeId;
    }

    get incidentType(): IncidentTypes | null | undefined {
        return this.props.incidentType;
    }

    get startTime(): Date {
        return this.props.startTime;
    }

    get endTime(): Date | null | undefined {
        return this.props.endTime;
    }

    get status(): IncidentsStatus {
        return this.props.status;
    }
    
    get description(): string {
        return this.props.description;
    }

    get createdBy(): string {
        return this.props.createdBy;
    }

    get scope(): IncidentsScope {
        return this.props.scope;
    }

    get affectedVveIds(): string[] {
        return this.props.affectedVveIds;
    }

    get durationMinutes(): number | null | undefined {
        return this.props.durationMinutes;
    }

    private constructor(props: IIncidents, id?: UniqueEntityID) {
        super(props, id);
    }

    public static create(props: IIncidents, id?: UniqueEntityID): Incidents {
        // If an IncidentTypes aggregate is provided, align incidentTypeId and severity with it
        if (props.incidentType) {
            // Your IncidentTypes uses "code" as the identifier value object
            // and its value is the string code like "T-INC001"
            const typeCode = props.incidentType.code?.value;

            if (typeCode && typeCode.trim().length > 0) {
                props.incidentTypeId = typeCode;
            }
        }

        if (!props.incidentTypeId || props.incidentTypeId.trim() === "") return null;
        if (!props.createdBy || props.createdBy.trim() === "") return null;

        if (!props.startTime || !(props.startTime instanceof Date)) return null;
        if (Number.isNaN(props.startTime.getTime())) return null;

        if (!props.description || props.description.trim() === "") return null;

        if (!props.scope) return null;
        if (!props.status) return null;

        if (!Array.isArray(props.affectedVveIds)) return null;

        if (props.endTime) {
            if (!(props.endTime instanceof Date)) return null;
            if (Number.isNaN(props.endTime.getTime())) return null;
            if (props.endTime.getTime() < props.startTime.getTime()) return null;
        }

        if (props.scope === IncidentsScope.SPECIFIC) {
            if (props.affectedVveIds.length === 0) return null;
        }

        if (props.scope === IncidentsScope.UPCOMING) {
            if (!props.upcomingFrom || !props.upcomingTo) return null;
            if (!(props.upcomingFrom instanceof Date) || !(props.upcomingTo instanceof Date)) return null;
            if (Number.isNaN(props.upcomingFrom.getTime()) || Number.isNaN(props.upcomingTo.getTime())) return null;
            if (props.upcomingTo.getTime() < props.upcomingFrom.getTime()) return null;
        }

        if (props.status === IncidentsStatus.RESOLVED) {
            if (!props.endTime) return null;
            props.durationMinutes = Incidents.computeDurationMinutes(props.startTime, props.endTime);
        } else {
            props.endTime = props.endTime ?? null;
            props.durationMinutes = null;
        }

        const idValue = id ? id.toString() : undefined;
        const customIdValue = IncidentsId.create(idValue).value;

        return new Incidents(props, new UniqueEntityID(customIdValue));
    }

    public resolve(endTime: Date): boolean {
        if (!endTime || !(endTime instanceof Date)) return false;
        if (Number.isNaN(endTime.getTime())) return false;
        if (endTime.getTime() < this.props.startTime.getTime()) return false;

        this.props.endTime = endTime;
        this.props.status = IncidentsStatus.RESOLVED;
        this.props.durationMinutes = Incidents.computeDurationMinutes(this.props.startTime, endTime);
        return true;
    }

    public attachVve(vveId: string): boolean {
        if (!vveId || vveId.trim() === "") return false;
        if (this.props.status === IncidentsStatus.RESOLVED) return false;

        if (!this.props.affectedVveIds.includes(vveId)) {
            this.props.affectedVveIds.push(vveId);
        }

        return true;
    }

    public detachVve(vveId: string): boolean {
        if (!vveId || vveId.trim() === "") return false;
        if (this.props.status === IncidentsStatus.RESOLVED) return false;

        this.props.affectedVveIds = this.props.affectedVveIds.filter(x => x !== vveId);

        // For SPECIFIC scope, removing the last VVE makes the incident invalid
        // We keep your behavior: return false if it becomes invalid
        if (this.props.scope === IncidentsScope.SPECIFIC && this.props.affectedVveIds.length === 0) {
            return false;
        }

        return true;
    }

    private static computeDurationMinutes(start: Date, end: Date): number {
        const diffMs = end.getTime() - start.getTime();
        return Math.floor(diffMs / 60000);
    }
}
