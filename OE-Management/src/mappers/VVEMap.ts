import { Mapper } from "../core/infra/Mapper";
import { VesselVisitExecution } from "../domain/vesselVisitExecution/VesselVisitExecution";
import { IVVEDTO } from "../dto/IVVEDTO";
import { IVVEPersistence } from "../dataschema/IVVEPersistence";
import { UniqueEntityID } from "../core/domain/UniqueEntityID";
import { ExecutionStatus } from "../domain/vesselVisitExecution/ExecutionStatus";
import { AuditInfo } from "../domain/AuditInfo";
import { ExecutedOperation } from "../domain/vesselVisitExecution/ExecutedOperation";


/**
 * VVEMap
 *
 * Data mapper responsible for converting Vessel Visit Execution (VVE) data
 * between the Domain layer, API DTOs, and Persistence schemas.
 *
 * Supported transformations:
 * - Domain -> DTO
 * - Domain -> Persistence
 * - Persistence -> Domain
 */
export class VVEMap extends Mapper<VesselVisitExecution> {

    /**
     * Maps a domain aggregate into a DTO suitable for API responses.
     */
    public static toDTO(vve: VesselVisitExecution): IVVEDTO {
        return {
            id: vve.id.toString(),
            vvnId: vve.vvnId,
            vesselId: vve.props.vesselId,
            operationPlanId: vve.props.operationPlanId,
            parentOperationPlanId: vve.props.parentOperationPlanId,
            actualArrivalTime: vve.props.actualArrivalTime.toISOString(),
            actualBerthTime: vve.props.actualBerthTime?.toISOString(),
            actualUnberthTime: vve.props.actualUnberthTime?.toISOString(),
            actualDepartureTime: vve.props.actualDepartureTime?.toISOString(),
            actualDockId: vve.props.actualDockId,
            actualCraneId: vve.props.actualCraneId,
            actualStorageId: vve.props.actualStorageId,
            actualStaffIds: vve.props.actualStaffIds,
            status: vve.status,
            discrepanciesNote: vve.props.discrepanciesNote,
            createdBy: vve.props.audit.createdBy,
            createdAt: vve.props.audit.createdAt.toISOString(),
            updatedAt: vve.props.audit.updatedAt?.toISOString(),
            updatedBy: vve.props.audit.updatedBy,
            reason: vve.props.audit.reason,

            executedOperations: (vve.props.executedOperations ?? []).map(op => ({
                operationPlanId: op.operationPlanId,
                dockId: op.dockId,
                craneId: op.craneId,
                storageId: op.storageId,
                staffIds: op.staffIds,
                startHour: op.startHour,
                endHour: op.endHour,
                arrivalHour: op.arrivalHour,
                desiredDepartureHour: op.desiredDepartureHour,
                delayMinutes: op.delayMinutes,
                executionNotes: op.executionNotes,
                isUnplanned: op.isUnplanned
            }))

        };
    }


    /**
     * Maps a domain aggregate into its persistence schema representation.
     */
    public static toPersistence(vve: VesselVisitExecution): IVVEPersistence {
        return {
            domainId: vve.id.toString(),
            vvnId: vve.vvnId,
            vesselId: vve.props.vesselId,
            operationPlanId: vve.props.operationPlanId,
            parentOperationPlanId: vve.props.parentOperationPlanId,
            actualArrivalTime: vve.props.actualArrivalTime,
            actualBerthTime: vve.props.actualBerthTime,
            actualUnberthTime: vve.props.actualUnberthTime,
            actualDepartureTime: vve.props.actualDepartureTime,
            actualDockId: vve.props.actualDockId,
            actualCraneId: vve.props.actualCraneId,
            actualStorageId: vve.props.actualStorageId,
            actualStaffIds: vve.props.actualStaffIds,
            status: vve.status,
            discrepanciesNote: vve.props.discrepanciesNote,
            audit: {
                createdAt: vve.props.audit.createdAt,
                createdBy: vve.props.audit.createdBy,
                updatedAt: vve.props.audit.updatedAt,
                updatedBy: vve.props.audit.updatedBy,
                reason: vve.props.audit.reason
            },
            executedOperations: (vve.props.executedOperations ?? [])
                .map(op => op.toPersistence())
        };
    }

    /**
     * Maps a raw persistence document into a domain aggregate.
     */
    public static toDomain(raw: any): VesselVisitExecution {

        const audit = new AuditInfo(
            raw.audit.createdBy,
            raw.audit.reason,
            new Date(raw.audit.createdAt),
            raw.audit.updatedAt ? new Date(raw.audit.updatedAt) : undefined,
            raw.audit.updatedBy
        );

        const vveOrError = VesselVisitExecution.create(
            {
                vvnId: raw.vvnId,
                vesselId: raw.vesselId,
                operationPlanId: raw.operationPlanId,
                parentOperationPlanId: raw.parentOperationPlanId,
                actualArrivalTime: new Date(raw.actualArrivalTime),
                actualBerthTime: raw.actualBerthTime ? new Date(raw.actualBerthTime) : undefined,
                actualUnberthTime: raw.actualUnberthTime ? new Date(raw.actualUnberthTime) : undefined,
                actualDepartureTime: raw.actualDepartureTime ? new Date(raw.actualDepartureTime) : undefined,
                actualDockId: raw.actualDockId,
                actualCraneId: raw.actualCraneId,
                actualStorageId: raw.actualStorageId,
                actualStaffIds: raw.actualStaffIds ?? [],
                executedOperations: (raw.executedOperations ?? [])
                    .map(op => ExecutedOperation.fromPersistence(op)),
                status: raw.status as ExecutionStatus,
                discrepanciesNote: raw.discrepanciesNote,
                audit
            },
            new UniqueEntityID(raw.domainId)
        );

        if (vveOrError.isFailure) {
            throw new Error(vveOrError.error);
        }

        return vveOrError.getValue();
    }
}
