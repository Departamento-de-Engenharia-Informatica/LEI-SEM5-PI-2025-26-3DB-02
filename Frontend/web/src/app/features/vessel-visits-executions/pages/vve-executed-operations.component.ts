import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

import { VesselVisitExecutionService } from '../services/vessel-visit-execution.service';
import { OperationsPlansService } from '../../operations-plans/services/operation-plans.service';
import { VesselVisitExecutionDto } from '../models/vessel-visits-execution.dto';

type PlanStatus = 'SCHEDULED' | 'STARTED' | 'COMPLETED' | 'CANCELLED' | 'DELAYED';

interface PlannedOpRow {
  operationPlanId: string;
  dockId: string;
  craneId: string;
  storageId?: string;
  staffIds: string[];

  startHour?: number;
  endHour?: number;
  arrivalHour?: number;
  desiredDepartureHour?: number;
  delayMinutes?: number;

  status?: PlanStatus;

  edit: {
    dockId: string;
    craneId: string;
    storageId?: string;
    staffIdsText: string;

    startHour?: number;
    endHour?: number;
    arrivalHour?: number;
    desiredDepartureHour?: number;
    delayMinutes?: number;

    executionNotes?: string;
    planStatus: PlanStatus;
    reasonForChange: string;
  };

  saving?: boolean;
  saved?: boolean;
  error?: string | null;
}

@Component({
  selector: 'app-vve-executed-operations',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './vve-executed-operations.component.html',
  styleUrls: ['./vve-executed-operations.component.scss']
})
export class VveExecutedOperationsComponent implements OnInit {
  private vveSvc = inject(VesselVisitExecutionService);
  private opSvc = inject(OperationsPlansService);

  loading = false;
  selectedVveId = '';
  vves: VesselVisitExecutionDto[] = [];

  parentPlan: any | null = null;
  rows: PlannedOpRow[] = [];

  /** Selected VVE (in memory). */
  get selectedVve(): VesselVisitExecutionDto | undefined {
    return this.vves.find(v => v.id === this.selectedVveId);
  }

  ngOnInit(): void {
    this.loadInProgressVVEs();
  }

  /** Loads VVEs that can be updated. */
  loadInProgressVVEs(): void {
    this.loading = true;

    this.vveSvc.listAll().subscribe({
      next: list => {
        this.vves = (list ?? []).filter(v => (v.status ?? '').toLowerCase() === 'in_progress');
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        Swal.fire({ icon: 'error', title: 'Failed', text: 'Could not load VVEs.' });
      }
    });
  }



  /** Loads parent plan and builds editable rows */
  loadParentPlan(): void {
    if (!this.selectedVveId) {
      this.parentPlan = null;
      this.rows = [];
      return;
    }

    this.loading = true;
    this.parentPlan = null;
    this.rows = [];

    this.vveSvc.getParentOperationPlan(this.selectedVveId).subscribe({
      next: plan => {
        this.parentPlan = plan;

        const items = this.extractPlanItems(plan);
        this.rows = items.map(i => this.toRow(i));

        this.loading = false;

        if (this.rows.length === 0) {
          Swal.fire({
            icon: 'info',
            title: 'No planned operations',
            text: 'Parent plan loaded, but no plan items were found to update.'
          });
        }
      },
      error: (err: any) => {
        this.loading = false;
        const msg = err?.error?.message || err?.error?.error || 'Could not load parent operation plan.';
        Swal.fire({ icon: 'error', title: 'Failed', text: msg });
      }
    });
  }


  /** Records an executed operation and syncs plan status. */
  record(row: PlannedOpRow): void {
    if (!this.selectedVve) return;

    row.saving = true;
    row.error = null;
    row.saved = false;

    const addReq = {
      operationPlanId: row.operationPlanId,
      overrides: this.buildOverrides(row)
    };

    this.vveSvc.addExecutedOperation(this.selectedVve.id, addReq).subscribe({
      next: () => this.syncPlanStatus(row),
      error: err => {
        row.saving = false;
        row.error = err?.error?.message || err?.error?.error || 'Failed to record executed operation.';
      }
    });
  }

  /** Updates the corresponding planned op status. */
  private syncPlanStatus(row: PlannedOpRow): void {
    const planId = this.getParentPlanId(this.parentPlan);
    if (!planId) {
      row.saving = false;
      row.error = 'Parent plan id not found.';
      return;
    }

    const vvnId = this.selectedVve?.vvnId;
    if (!vvnId) {
      row.saving = false;
      row.error = 'VVN id not found.';
      return;
    }

    const body = {
      reasonForChange: row.edit.reasonForChange || 'Execution update',
      status: row.edit.planStatus === 'DELAYED' ? 'STARTED' : row.edit.planStatus,
      delayMinutes:
        row.edit.planStatus === 'DELAYED'
          ? (row.edit.delayMinutes ?? row.delayMinutes ?? 0)
          : (row.edit.delayMinutes ?? row.delayMinutes),

      startHour: row.edit.startHour,
      endHour: row.edit.endHour,
      arrivalHour: row.edit.arrivalHour,
      desiredDepartureHour: row.edit.desiredDepartureHour,

      dockId: row.edit.dockId,
      craneId: row.edit.craneId,
      storageId: row.edit.storageId,
      staffIds: this.parseStaffIds(row.edit.staffIdsText)
    };

    this.opSvc.updatePlanItem(planId, vvnId, body).subscribe({
      next: () => {
        row.saving = false;
        row.saved = true;
      },
      error: err => {
        row.saving = false;
        row.error = err?.error?.message || 'Recorded, but failed to sync operation plan.';
      }
    });
  }

  /** Extracts items from plan payload. */
  private extractPlanItems(plan: any): any[] {
    if (Array.isArray(plan?.plans)) return plan.plans;
    if (Array.isArray(plan?.items)) return plan.items;
    if (Array.isArray(plan?.planItems)) return plan.planItems;
    return [];
  }

  /** Extracts the parent plan id from payload. */
  private getParentPlanId(plan: any): string | null {
    return plan?.id ?? plan?.operationPlanId ?? plan?.parentOperationPlanId ?? null;
  }

  /** Converts a plan item into an editable row. */
  private toRow(item: any): PlannedOpRow {
    const operationPlanId = String(item?.operationPlanId ?? item?.id ?? item?.planId ?? '');
    const staffIds = Array.isArray(item?.staffIds) ? item.staffIds : [];

    const dockId = String(item?.dockId ?? '');
    const craneId = String(item?.craneId ?? '');
    const storageId = item?.storageId ? String(item.storageId) : undefined;

    const startHour = this.toNumOrUndef(item?.startHour);
    const endHour = this.toNumOrUndef(item?.endHour);
    const arrivalHour = this.toNumOrUndef(item?.arrivalHour);
    const desiredDepartureHour = this.toNumOrUndef(item?.desiredDepartureHour);
    const delayMinutes = this.toNumOrUndef(item?.delayMinutes);

    return {
      operationPlanId,
      dockId,
      craneId,
      storageId,
      staffIds,

      startHour,
      endHour,
      arrivalHour,
      desiredDepartureHour,
      delayMinutes,

      status: item?.status,

      edit: {
        dockId,
        craneId,
        storageId,
        staffIdsText: staffIds.join(', '),

        startHour,
        endHour,
        arrivalHour,
        desiredDepartureHour,
        delayMinutes,

        executionNotes: '',
        planStatus: 'STARTED',
        reasonForChange: 'Execution update'
      },

      saving: false,
      saved: false,
      error: null
    };
  }

  /** Builds overrides for executed operation recording. */
  private buildOverrides(row: PlannedOpRow) {
    return {
      dockId: row.edit.dockId,
      craneId: row.edit.craneId,
      storageId: row.edit.storageId,
      staffIds: this.parseStaffIds(row.edit.staffIdsText),

      startHour: row.edit.startHour,
      endHour: row.edit.endHour,
      arrivalHour: row.edit.arrivalHour,
      desiredDepartureHour: row.edit.desiredDepartureHour,
      delayMinutes: row.edit.delayMinutes,

      executionNotes: row.edit.executionNotes
    };
  }

  /** Parses comma separated staff ids. */
  private parseStaffIds(text: string): string[] {
    return (text || '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
  }

  /** Converts to number or undefined. */
  private toNumOrUndef(v: any): number | undefined {
    const n = Number(v);
    return Number.isFinite(n) ? n : undefined;
  }
}
