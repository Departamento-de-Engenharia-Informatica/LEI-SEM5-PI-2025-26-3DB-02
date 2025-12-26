import { Mapper } from "../core/infra/Mapper";
import { OperationPlan } from "../domain/operationPlan/OperationPlan";
import { IOperationPlanDTO } from "../dto/IOperationPlanDTO";
import { IOperationPlanPersistence } from "../dataschema/IOperationPlanPersistence";
import { OperationPlanStatus } from "../domain/operationPlan/OperationPlanStatus";
import { UniqueEntityID } from "../core/domain/UniqueEntityID";

/**
 * Data Mapper for the OperationPlan entity.
 * Handles transformations between Domain, DTO, and Persistence layers.
 */
export class OperationPlanMap extends Mapper<OperationPlan> {

    /**
     * Maps a Domain Entity to a Data Transfer Object (DTO).
     * Used for API responses.
     */
    public static toDTO(plan: OperationPlan, isPreview: boolean = false): IOperationPlanDTO {
        return {
            id: isPreview ? "Item without ID for preview" : plan.id.toString(),
            sequentialId: plan.sequentialId,
            vvnId: plan.vvnId,
            vesselId: plan.vesselId,
            dockId: plan.dockId,
            craneId: plan.props.craneId,
            storageId: plan.props.storageId,
            staffIds: plan.props.staffIds,
            startHour: plan.props.startHour,
            endHour: plan.props.endHour,
            arrivalHour: plan.props.arrivalHour,
            desiredDepartureHour: plan.props.desiredDepartureHour,
            delayMinutes: plan.delay,
            status: plan.props.status ? String(plan.props.status) : "SCHEDULED"
        };
    }

    /**
     * Maps a Domain Entity to a Persistence schema (Database document).
     */
    public static toPersistence(plan: OperationPlan): any {
        return {
            domainId: plan.id.toString(),
            vvnId: plan.vvnId,
            sequentialId: plan.sequentialId,
            vesselId: plan.vesselId,
            dockId: plan.dockId,
            craneId: plan.props.craneId || "",
            storageId: plan.props.storageId || "",
            staffIds: plan.props.staffIds || [],
            startHour: plan.props.startHour,
            endHour: plan.props.endHour,
            arrivalHour: plan.props.arrivalHour,
            desiredDepartureHour: plan.props.desiredDepartureHour,
            delayMinutes: plan.delay || 0,
            status: plan.props.status
        };
    }

    /**
     * Maps a raw Database object back into a Domain Entity.
     * Ensures data types are correctly cast and defaults are applied.
     */
    public static toDomain(raw: any): OperationPlan {
        const rawId = raw.domainId || raw.id;
        const domainId = (rawId === "Item without ID for preview" || !rawId)
            ? undefined
            : new UniqueEntityID(rawId);
        
        const seqId = raw.sequentialId || raw.id;

        const planOrError = OperationPlan.create({
            sequentialId: seqId,
            vvnId: raw.vvnId,
            vesselId: raw.vesselId,
            dockId: raw.dockId,
            craneId: raw.craneId || "",
            storageId: raw.storageId || "",
            staffIds: raw.staffIds || [],
            startHour: Number(raw.startHour),
            endHour: Number(raw.endHour),
            arrivalHour: Number(raw.arrivalHour),
            desiredDepartureHour: Number(raw.desiredDepartureHour),
            delayMinutes: Number(raw.delayMinutes || 0),
            status: raw.status as OperationPlanStatus,
            parentOperationPlanId: raw.parentOperationPlanId,
        }, domainId);

        return planOrError;
    }
}