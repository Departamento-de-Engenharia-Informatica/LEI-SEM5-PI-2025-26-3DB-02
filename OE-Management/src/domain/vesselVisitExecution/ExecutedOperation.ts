

import { AggregateRoot } from "../../core/domain/AggregateRoot";

export interface ExecutedOperationProps {
    operationPlanId?: string; // undefined if unplanned
    dockId: string;
    craneId: string;
    storageId?: string;
    staffIds: string[];
    startHour: number;
    endHour: number;
    executionNotes?: string;
    isUnplanned: boolean;
}
export interface ExecutedOperationOverrides {
    dockId?: string;
    craneId?: string;
    storageId?: string;
    staffIds?: string[];
    startHour?: number;
    endHour?: number;
    executionNotes?: string;
}

export class ExecutedOperation {
    private props: ExecutedOperationProps;

    private constructor(props: ExecutedOperationProps) {
        this.props = props;
    }

    get isUnplanned(): boolean {
        return this.props.isUnplanned;
    }

    get operationPlanId(): string | undefined {
        return this.props.operationPlanId;
    }

    static createFromOperationPlan(
        operationPlan: OperationPlan,
        overrides?: ExecutedOperationOverrides
    ): ExecutedOperation {
        return new ExecutedOperation({
            operationPlanId: operationPlan.id.toString(),
            dockId: overrides?.dockId ?? operationPlan.props.dockId,
            craneId: overrides?.craneId ?? operationPlan.props.craneId,
            storageId: overrides?.storageId ?? operationPlan.props.storageId,
            staffIds: overrides?.staffIds ?? [...operationPlan.props.staffIds],
            executionNotes: overrides?.executionNotes,
            isUnplanned: false
        });
    }

    static createUnplanned(props: {
        dockId: string;
        craneId: string;
        storageId?: string;
        staffIds: string[];
        executionNotes?: string;
    }): ExecutedOperation {
        return new ExecutedOperation({
            ...props,
            isUnplanned: true
        });
    }
}
