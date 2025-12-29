import { AggregateRoot } from "../../core/domain/AggregateRoot";
import { UniqueEntityID } from "../../core/domain/UniqueEntityID";
import { Result } from "../../core/logic/Result";
import { OperationPlansId } from "./OperationPlansId";
import { OperationPlan } from "./OperationPlan";
import { AuditInfo } from "../AuditInfo";
import { ALLOWED_ALGORITHMS, PlanningAlgorithm } from "./PlanningAlgorithm";

/**
 * Properties defining the OperationPlans aggregate.
 */
interface OperationPlansProps {
    targetDay: Date;
    totalDelayMinutes: number;
    scheduledVessels: number;
    algorithm: string;
    audit: AuditInfo;
    plans: OperationPlan[];
    vvnIds: string[];
    warnings?: string[];
}

/**
 * Aggregate Root representing the daily operation planning.
 * Manages a collection of individual vessel operation plans.
 */
export class OperationPlans extends AggregateRoot<OperationPlansProps> {

    get operationPlansId(): OperationPlansId {
        return OperationPlansId.create(this.id);
    }

    get targetDay(): Date {
        return this.props.targetDay;
    }

    get algorithm(): string {
        return this.props.algorithm;
    }

    get plans(): OperationPlan[] {
        return this.props.plans;
    }

    get vvnIds(): string[] {
        return this.props.vvnIds;
    }
    
    get audit(): AuditInfo {
        return this.props.audit;
    }

    private constructor(props: OperationPlansProps, id?: UniqueEntityID) {
        super(props, id);
    }

    /**
     * Factory method to create an OperationPlans instance.
     * Validates business invariants such as dates, algorithms, and resource conflicts.
     * * @param props - Plan properties (excluding auto-calculated audit and vessel counts).
     * @param createdBy - Email of the user creating the plan.
     * @param id - Optional unique identifier.
     * @returns A Result object containing the instance or an error message.
     */
    public static create(
        props: Omit<OperationPlansProps, 'scheduledVessels' | 'audit'>,
        createdBy: string,
        id?: UniqueEntityID
    ): Result<OperationPlans> {

        // 1. Algorithm Validation
        if (!ALLOWED_ALGORITHMS.includes(props.algorithm as PlanningAlgorithm)) {
            return Result.fail<OperationPlans>(
                `Invalid algorithm '${props.algorithm}'. Allowed: ${ALLOWED_ALGORITHMS.join(', ')}`
            );
        }

        // 2. Date Validation (Must be Today or Future)
        const planDate = new Date(props.targetDay);
        planDate.setHours(0, 0, 0, 0);

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        if ((!id || id.value === null) && planDate < today) {
            return Result.fail<OperationPlans>("Plan date must be today or a future date.");
        }


        // 3. Custom ID Generation (OPL-XXXXXXXX)
        // If id is null/undefined, OperationPlansId.create() generates the custom OPL prefix.
        const opIdValue = OperationPlansId.create(id).value;
        const finalId = new UniqueEntityID(opIdValue);

        // 4. Business Invariant: Crane Resource Conflict Validation
        // Ensures the same crane is not assigned to different vessels at overlapping times.
        const hasCraneConflict = props.plans.some(planA =>
            props.plans.some(planB =>
                planA !== planB &&
                planA.props.craneId === planB.props.craneId &&
                planA.props.startHour < planB.props.endHour &&
                planA.props.endHour > planB.props.startHour
            )
        );

        if (hasCraneConflict) {
            return Result.fail<OperationPlans>(
                "Resource Conflict: The same crane cannot be assigned to two vessels simultaneously."
            );
        }

        const vvnIds = [...new Set(props.plans.map(p => p.vvnId))].filter(id => !!id);

        // 5. Instance creation with formatted ID and Audit Info
        const operationPlans = new OperationPlans({
            ...props,
            vvnIds: vvnIds,
            scheduledVessels: props.plans.length,
            audit: new AuditInfo(createdBy)
        }, finalId);

        return Result.ok<OperationPlans>(operationPlans);
    }

    /**
     * Updates the execution order of a specific VVN within this OperationPlans aggregate.
     * @param vvnId - The Vessel Visit Notification ID to reorder.
     * @param newSequentialId - The new execution order index.
     */
    public reorderPlanItem(vvnId: string, newSequentialId: number): void {
        const plan = this.props.plans.find(p => p.props.vvnId === vvnId);
        if (!plan) {
            throw new Error(`VVN '${vvnId}' not found in this Operational Plan.`);
        }

        // Update the sequentialId
        plan.props.sequentialId = newSequentialId;

        // Optional: re-sort plans by sequentialId
        this.props.plans.sort((a, b) => a.props.sequentialId - b.props.sequentialId);
    }

    /**
     * Replaces an existing OperationPlan in the aggregate.
     * @param vvnId - The VVN of the plan to replace
     * @param updatedPlan - The new OperationPlan instance
     */
    public replacePlan(vvnId: string, updatedPlan: OperationPlan): void {
        const index = this.props.plans.findIndex(p => p.vvnId === vvnId);
        if (index === -1) {
            throw new Error(`VVN '${vvnId}' not found in this Operational Plan.`);
        }

        // Replace the old plan with the new one
        this.props.plans[index] = updatedPlan;

        // Optional: maintain sequential order
        this.props.plans.sort((a, b) => a.props.sequentialId - b.props.sequentialId);
    }

    /**
     * Recalculates aggregate-level derived data based on the current plans.
     */
    public recalculate(): void {
        // 1. Recalculate total delay (sum of all plan delays)
        this.props.totalDelayMinutes = this.props.plans.reduce(
            (sum, plan) => sum + (plan.props.delayMinutes || 0),
            0
        );

        // 2. Update the count of scheduled vessels
        this.props.scheduledVessels = this.props.plans.length;
    }
}