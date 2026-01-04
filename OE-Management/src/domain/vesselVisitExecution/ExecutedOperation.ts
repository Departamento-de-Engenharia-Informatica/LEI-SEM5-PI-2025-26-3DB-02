

import { AggregateRoot } from "../../core/domain/AggregateRoot";
import {raw} from "express";
import { OperationPlan } from "../operationPlan/OperationPlan";


export interface ExecutedOperationProps {
    operationPlanId?: string; // undefined if unplanned
    dockId: string;
    craneId: string;
    storageId?: string;
    staffIds?: string[];
    startHour: number;
    endHour: number;
    arrivalHour?: number;
    desiredDepartureHour?: number;
    delayMinutes?: number;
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
    arrivalHour?: number;
    desiredDepartureHour?: number;
    delayMinutes?: number;
    executionNotes?: string;
}

export class ExecutedOperation {
    private _props: ExecutedOperationProps;

    private constructor(props: ExecutedOperationProps) {
        this._props = props;
    }

    get isUnplanned(): boolean {
        return this._props.isUnplanned;
    }

    get operationPlanId(): string | undefined {
        return this._props.operationPlanId;
    }

    

    get dockId() { return this._props.dockId; }
    get craneId() { return this._props.craneId; }
    get storageId() { return this._props.storageId; }
    get staffIds() { return this._props.staffIds; }
    get executionNotes() { return this._props.executionNotes; }
    
    get startHour(): number { 
        return this._props.startHour;
    }
    get endHour(): number {
        return this._props.endHour;
    }
    get arrivalHour(): number {
        return this._props.arrivalHour;
    }
    get desiredDepartureHour(): number {
        return this._props.desiredDepartureHour;
    }
    get delayMinutes(): number {
        return this._props.delayMinutes;
    }


    get props(): ExecutedOperationProps {
        return this._props;
    }

    toPersistence(): ExecutedOperationProps {
        return { ...this._props };
    }

    static fromPersistence(raw: ExecutedOperationProps): ExecutedOperation {
        return new ExecutedOperation(raw);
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
            startHour: overrides?.startHour ?? operationPlan.props.startHour,
            endHour: overrides?.endHour ?? operationPlan.props.endHour,
            arrivalHour: overrides?.arrivalHour ?? operationPlan.props.arrivalHour,
            desiredDepartureHour: overrides?.desiredDepartureHour ?? operationPlan.props.desiredDepartureHour,
            delayMinutes: overrides?.delayMinutes ?? operationPlan.props.delayMinutes,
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
        startHour: number;
        endHour: number;
        arrivalHour?: number;
        desiredDepartureHour?: number;
        delayMinutes?: number;
    }): ExecutedOperation {
        return new ExecutedOperation({
            ...props,
            isUnplanned: true
        });
    }
}
