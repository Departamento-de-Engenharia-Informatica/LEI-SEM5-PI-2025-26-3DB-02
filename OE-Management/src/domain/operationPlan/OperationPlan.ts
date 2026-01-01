import { Entity } from "../../core/domain/Entity";
import { UniqueEntityID } from "../../core/domain/UniqueEntityID";
import { OperationPlanId } from "./OperationPlanId";
import { OperationPlanStatus } from "./OperationPlanStatus";

/**
 * Properties required to create an OperationPlan entity.
 * Represents an individual vessel's operation schedule.
 */
interface OperationPlanProps {
    sequentialId: number;
    vvnId: string;
    vesselId: string;
    dockId: string;
    craneId: string;
    storageId: string;
    staffIds: string[];
    startHour: number;
    endHour: number;
    arrivalHour: number;
    desiredDepartureHour: number;
    delayMinutes: number;
    status: OperationPlanStatus;

}

/**
 * Entity representing a single Operation Plan record for a specific vessel.
 */
export class OperationPlan extends Entity<OperationPlanProps> {

    get operationPlanId(): OperationPlanId {
        return OperationPlanId.create(this.id);
    }
    get vvnId(): string { return this.props.vvnId; }
    get sequentialId(): number { return this.props.sequentialId; }
    get status(): OperationPlanStatus { return this.props.status; }
    get vesselId(): string { return this.props.vesselId; }
    get dockId(): string { return this.props.dockId; }
    get delay(): number { return this.props.delayMinutes; }

    private constructor(props: OperationPlanProps, id?: UniqueEntityID) {
        super(props, id);
    }

    /**
     * Factory method to create an OperationPlan instance.
     * It ensures the entity has a properly formatted custom ID (e.g., PN-XXXX).
     * * @param props - The operation details for the vessel.
     * @param id - Optional existing UniqueEntityID.
     * @returns A new OperationPlan entity instance.
     */
    public static create(props: OperationPlanProps, id?: UniqueEntityID): OperationPlan | null {
        if (!props.vvnId || props.vvnId.trim() === "") {
            return null;
        }

        if (!props.vesselId || props.vesselId.trim() === "") {
            return null;
        }

        if (props.startHour < 0 || props.endHour < props.startHour) {
            return null;
        }
        
        // If no ID is provided or if the ID is a standard GUID (length > 30), 
        // generate a custom ID with the PN-XXXX format.
        const idValue = id ? id.toString() : undefined;
        const customIdValue = OperationPlanId.create(idValue).value;

        return new OperationPlan(props, new UniqueEntityID(customIdValue));
    }

    get craneId(): string {
        return this.props.craneId;
    }

    get startHour(): number {
        return this.props.startHour;
    }

    get endHour(): number {
        return this.props.endHour;
    }
    
    public markAsExecuted(userEmail: string): void {
        if (this.props.status === OperationPlanStatus.COMPLETED) {
            throw new Error("OperationPlan already completed.");
        }

        this.props.status = OperationPlanStatus.COMPLETED;
        
    }

}