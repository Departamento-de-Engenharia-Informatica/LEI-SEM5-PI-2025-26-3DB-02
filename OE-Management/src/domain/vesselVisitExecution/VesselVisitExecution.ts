import { AggregateRoot } from "../../core/domain/AggregateRoot";
import { UniqueEntityID } from "../../core/domain/UniqueEntityID";
import { Result } from "../../core/logic/Result";
import { ExecutionId } from "./ExecutionId";
import { ExecutionStatus } from "./ExecutionStatus";
import { AuditInfo } from "../AuditInfo";

/**
 * Properties of the Vessel Visit Execution aggregate.
 *
 * This aggregate represents the real operational execution of a planned vessel visit.
 * It links execution data to the corresponding operational plan and records actual times
 * and resources used during port operations.
 */
interface VVEProps {
    /** Vessel Visit Notification identifier (planning reference). */
    vvnId: string;

    /** Vessel identifier (business reference). */
    vesselId: string;

    /** Identifier of the specific plan line (child plan), typically PN-XXXX. */
    operationPlanId: string;

    /** Identifier of the parent plan aggregate, typically OPL-XXXX. */
    parentOperationPlanId: string;

    /** Actual arrival time recorded during execution. */
    actualArrivalTime: Date;

    /** Actual berthing time, if already recorded. */
    actualBerthTime?: Date;

    /** Actual unberthing time, if already recorded. */
    actualUnberthTime?: Date;

    /** Actual departure time, if already recorded. */
    actualDepartureTime?: Date;

    /**
     * Actual dock used during execution.
     * On creation, this field is initialized from the planned dock.
     */
    actualDockId: string;

    /**
     * Actual crane used during execution.
     * On creation, this field is initialized from the planned crane.
     */
    actualCraneId: string;

    /**
     * Actual storage area used during execution.
     * On creation, this field is initialized from the planned storage.
     */
    actualStorageId: string;

    /**
     * Actual staff assigned during execution.
     * On creation, this field is initialized from the planned staff list.
     */
    actualStaffIds: string[];

    /** Current execution status. */
    status: ExecutionStatus;

    /** Optional note describing discrepancies between plan and execution. */
    discrepanciesNote?: string;

    /** Audit information for creation and update tracking. */
    audit: AuditInfo;
}

/**
 * VesselVisitExecution aggregate root.
 *
 * Captures real execution facts and maintains the operational link to planning:
 * - References the planning identifiers (VVN, OPL, PN)
 * - Stores actual timestamps and actual resources
 * - Tracks discrepancies and audit trail updates
 */
export class VesselVisitExecution extends AggregateRoot<VVEProps> {
    /**
     * Returns the internal aggregate identifier.
     */
    get id(): UniqueEntityID {
        return this._id;
    }

    /**
     * Returns the execution identifier as a string.
     */
    get executionId(): string {
        return this._id.toString();
    }

    /**
     * Returns the planning VVN identifier associated with this execution.
     */
    get vvnId(): string {
        return this.props.vvnId;
    }

    /**
     * Returns the current lifecycle status of the execution.
     */
    get status(): ExecutionStatus {
        return this.props.status;
    }

    private constructor(props: VVEProps, id?: UniqueEntityID) {
        super(props, id);
    }

    /**
     * Updates the berthing timestamp and dock, and detects discrepancies.
     *
     * Discrepancy rule:
     * If the provided dock differs from the planned dock recorded at creation time,
     * a discrepancy note is written and the audit reason is updated.
     *
     * Requirement: 4.1.8
     *
     * @param berthTime Actual berthing time
     * @param dockId Actual dock identifier
     */
    public recordBerthing(berthTime: Date, dockId: string, userEmail: string): void {
        // Chronological Validation
        if (berthTime < this.props.actualArrivalTime) {
            throw new Error("Berth time cannot be earlier than arrival time.");
        }
        
        // 1. Business Logic: Check for dock discrepancies
        if (this.props.actualDockId !== dockId) {
            this.props.discrepanciesNote = `Dock mismatch: Planned ${this.props.actualDockId} but birthed at ${dockId}`;
        }

        // 2. Update Properties
        this.props.actualBerthTime = berthTime;
        this.props.actualDockId = dockId;

        // 3. Update Audit
        // This will now work because 'audit' is an instance of AuditInfo
        this.props.audit = this.props.audit.update(
            userEmail,
            `Actual berth time recorded at ${dockId}`
        );
    }

    /**
     * Creates a new VesselVisitExecution aggregate.
     *
     * Validation:
     * Ensures that mandatory planning and execution initialization data exists.
     * If any required field is missing, creation fails with a descriptive message.
     *
     * Defaults:
     * - actualStaffIds defaults to []
     * - status defaults to IN_PROGRESS
     * - discrepanciesNote defaults to "Not Provided"
     *
     * @param props Aggregate properties
     * @param id Optional UniqueEntityID for re-hydration from persistence
     * @returns Result containing the created aggregate on success, or an error on failure
     */
    public static create(props: VVEProps, id?: UniqueEntityID): Result<VesselVisitExecution> {
        try {
            const mandatoryFields = [
                { field: props.vvnId, name: 'VVN ID' },
                { field: props.vesselId, name: 'Vessel ID' },
                { field: props.operationPlanId, name: 'Operation Plan ID' },
                { field: props.parentOperationPlanId, name: 'Parent Plan ID' },
                { field: props.actualArrivalTime, name: 'Actual Arrival Time' },
                { field: props.actualDockId, name: 'Actual Dock' },
                { field: props.actualCraneId, name: 'Actual Crane' }
            ];

            for (const f of mandatoryFields) {
                if (!f.field) {
                    return Result.fail<VesselVisitExecution>(`Field ${f.name} is missing in planned data.`);
                }
            }

            const vve = new VesselVisitExecution({
                ...props,
                actualStaffIds: props.actualStaffIds || [],
                status: props.status ?? ExecutionStatus.IN_PROGRESS,
                discrepanciesNote: props.discrepanciesNote ?? "Not Provided"
            }, id);

            return Result.ok<VesselVisitExecution>(vve);
        } catch (err) {
            return Result.fail<VesselVisitExecution>(`Unexpected domain error: ${err.message}`);
        }
    }
}
