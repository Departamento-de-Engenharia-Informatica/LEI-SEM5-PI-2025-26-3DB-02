import { Mapper } from "../core/infra/Mapper";
import { VesselVisitExecution } from "../domain/vesselVisitExecution/VesselVisitExecution";
import { IVVEDTO } from "../dto/IVVEDTO";
import { IVVEPersistence } from "../dataschema/IVVEPersistence";
import { UniqueEntityID } from "../core/domain/UniqueEntityID";
import { ExecutionStatus } from "../domain/vesselVisitExecution/ExecutionStatus";
import { AuditInfo } from "../domain/AuditInfo";

/**
 * VVEMap
 *
 * Data mapper responsible for converting Vessel Visit Execution (VVE) data
 * between the Domain layer, API DTOs, and Persistence schemas.
 *
 * Supported transformations:
 * - Domain -> DTO: Used for API responses
 * - Domain -> Persistence: Used to store aggregates in MongoDB
 * - Persistence -> Domain: Used to rehydrate aggregates when loading from MongoDB
 *
 * Notes:
 * - Date fields are serialized to ISO 8601 strings in DTOs
 * - Date fields are stored as Date objects in persistence
 * - The domain identifier is stored as `domainId` in persistence and mapped back
 *   into a UniqueEntityID when reconstructing the aggregate
 */
export class VVEMap extends Mapper<VesselVisitExecution> {

    /**
     * Maps a domain aggregate into a DTO suitable for API responses.
     *
     * Behavior:
     * - Converts all Date fields to ISO 8601 strings
     * - Flattens audit metadata into top level response fields
     *
     * @param vve Domain aggregate instance
     * @returns API DTO representation of the VVE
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
            reason: vve.props.audit.reason
        };
    }

    /**
     * Maps a domain aggregate into its persistence schema representation.
     *
     * Behavior:
     * - Stores the domain identifier as `domainId`
     * - Keeps date fields as Date objects for MongoDB storage
     * - Stores audit metadata as a nested object
     *
     * @param vve Domain aggregate instance
     * @returns Persistence representation of the VVE
     */
    public static toPersistence(vve: VesselVisitExecution): IVVEPersistence {
        return {
            domainId: vve.id.toString(),
            vvnId: vve.vvnId,
            operationPlanId: vve.props.operationPlanId,
            parentOperationPlanId: vve.props.parentOperationPlanId,
            vesselId: vve.props.vesselId,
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
            }
        };
    }

    /**
     * Maps a raw persistence document into a domain aggregate.
     *
     * Behavior:
     * - Rehydrates the aggregate with the stored `domainId`
     * - Casts date fields into Date objects
     * - Preserves the stored status as ExecutionStatus
     *
     * @param raw Persistence document (MongoDB record)
     * @returns Reconstructed domain aggregate, or null if reconstruction fails
     */
    public static toDomain(raw: any): VesselVisitExecution {
        const audit = new AuditInfo(
            raw.audit.createdBy,
            raw.audit.reason,
            new Date(raw.audit.createdAt),
            new Date(raw.audit.updatedAt), 
            raw.audit.updatedBy
        );
        
        const vveOrError = VesselVisitExecution.create(
            {
                vvnId: raw.vvnId,
                vesselId: raw.vesselId,
                operationPlanId: raw.operationPlanId,
                parentOperationPlanId: raw.parentOperationPlanId,
                actualArrivalTime: new Date(raw.actualArrivalTime),
                actualBerthTime: raw.actualBerthTime ? new Date(raw.actualBerthTime) : null,
                actualUnberthTime: raw.actualUnberthTime ? new Date(raw.actualUnberthTime) : null,
                actualDepartureTime: raw.actualDepartureTime ? new Date(raw.actualDepartureTime) : null,
                actualDockId: raw.actualDockId,
                actualCraneId: raw.actualCraneId,
                actualStorageId: raw.actualStorageId,
                actualStaffIds: raw.actualStaffIds,
                status: raw.status as ExecutionStatus,
                discrepanciesNote: raw.discrepanciesNote,
                audit: audit
            },
            new UniqueEntityID(raw.domainId)
        );

        return vveOrError.isSuccess ? vveOrError.getValue() : null;
    }
}
