import { Entity } from "../../core/domain/Entity";
import { UniqueEntityID } from "../../core/domain/UniqueEntityID";
import { IncidentsId } from "./IncidentsId";
import { IncidentsStatus } from "./IncidentsStatus";
import { IncidentsScope } from "./IncidentsScope";

interface IIncidents {
    incidentTypeId: string;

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

export class Incidents extends Entity<IIncidents> {
    get incidentId(): IncidentsId {
        return IncidentsId.create(this.id.toString());
    }

    get incidentTypeId(): string {
        return this.props.incidentTypeId;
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

    private constructor(props: IIncidents, id: UniqueEntityID) {
        super(props, id);
    }

    public static create(props: IIncidents, id?: UniqueEntityID): Incidents | null {
        // Require an explicit id, no auto generation
        if (!id || !id.toString().trim()) return null;

        if (!props.incidentTypeId || props.incidentTypeId.trim() === "") return null;
        if (!props.createdBy || props.createdBy.trim() === "") return null;

        if (!props.startTime || !(props.startTime instanceof Date)) return null;
        if (Number.isNaN(props.startTime.getTime())) return null;

        if (!props.description || props.description.trim() === "") return null;

        if (!props.scope) return null;

        if (!Array.isArray(props.affectedVveIds)) return null;

        if (props.endTime) {
            if (!(props.endTime instanceof Date)) return null;
            if (Number.isNaN(props.endTime.getTime())) return null;
            if (props.endTime.getTime() < props.startTime.getTime()) return null;
        }

        if (props.scope === IncidentsScope.SPECIFIC && props.affectedVveIds.length === 0) {
            return null;
        }

        if (props.scope === IncidentsScope.UPCOMING) {
            if (!props.upcomingFrom || !props.upcomingTo) return null;
            if (!(props.upcomingFrom instanceof Date) || !(props.upcomingTo instanceof Date)) return null;
            if (props.upcomingTo.getTime() < props.upcomingFrom.getTime()) return null;
        }

        if (props.status === IncidentsStatus.RESOLVED) {
            if (!props.endTime) return null;
            props.durationMinutes = Incidents.computeDurationMinutes(props.startTime, props.endTime);
        } else {
            props.durationMinutes = null;
        }

        // Validate id format using IncidentsId, do not generate
        const idStr = id.toString().trim();
        const validated = IncidentsId.create(idStr);
        if (!validated || !validated.value) return null;

        return new Incidents(props, new UniqueEntityID(validated.value));
    }

    public resolve(endTime: Date): boolean {
        if (!endTime || !(endTime instanceof Date)) return false;
        if (endTime.getTime() < this.props.startTime.getTime()) return false;

        this.props.endTime = endTime;
        this.props.status = IncidentsStatus.RESOLVED;
        this.props.durationMinutes = Incidents.computeDurationMinutes(this.props.startTime, endTime);
        return true;
    }

    public attachVve(vveId: string): boolean {
        const vve = (vveId ?? "").trim();
        if (!vve || this.props.status === IncidentsStatus.RESOLVED) return false;

        // Only meaningful for SPECIFIC scope
        if (this.props.scope !== IncidentsScope.SPECIFIC) return false;

        if (!this.props.affectedVveIds.includes(vve)) {
            this.props.affectedVveIds.push(vve);
        }

        return true;
    }

    public detachVve(vveId: string): boolean {
        const vve = (vveId ?? "").trim();
        if (!vve || this.props.status === IncidentsStatus.RESOLVED) return false;

        // Only meaningful for SPECIFIC scope
        if (this.props.scope !== IncidentsScope.SPECIFIC) return false;

        // If it is not attached, consider it a no-op
        if (!this.props.affectedVveIds.includes(vve)) return true;

        const next = this.props.affectedVveIds.filter(x => x !== vve);

        // Prevent invalid state, do NOT mutate if it would break invariants
        if (next.length === 0) return false;

        this.props.affectedVveIds = next;
        return true;
    }


    private static computeDurationMinutes(start: Date, end: Date): number {
        return Math.floor((end.getTime() - start.getTime()) / 60000);
    }
}
