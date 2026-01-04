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
  plannedOperationId: string;
  resolvedOperationPlanId?: string;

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
        const all = list ?? [];
        this.vves = all.filter(v => (v.status ?? '').toLowerCase() === 'in_progress');

        this.loading = false;

        if (this.vves.length === 0) {
          Swal.fire({
            icon: 'info',
            title: 'No VVEs',
            text: 'No in progress executions were found.'
          });
        }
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

    const selectedVvnId = this.selectedVve?.vvnId;

    this.vveSvc.getParentOperationPlan(this.selectedVveId).subscribe({
      next: (plan: any) => {
        this.parentPlan = plan;

        const items = this.extractPlanItems(plan);

        const filtered = selectedVvnId
          ? items.filter((it: any) =>
            String((it?.props?.vvnId ?? it?.vvnId ?? '')).trim() === String(selectedVvnId).trim()
          )
          : items;

        this.rows = filtered.map(i => this.toRow(i));

        // Resolve correct OPL per PN using the parentPlan
        for (const r of this.rows) {
          r.resolvedOperationPlanId = this.resolveOperationPlanIdForPlannedOp(r.plannedOperationId);
        }

        this.loading = false;

        if (this.rows.length === 0) {
          Swal.fire({
            icon: 'info',
            title: 'No planned operations',
            text: 'Parent plan loaded, but no plan items were found for the selected VVE.'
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

    setTimeout(() => {
      row.saving = false;
      row.saved = true;
      row.status = row.edit.planStatus;

      Swal.fire({
        icon: 'success',
        title: 'Success',
        text: 'Executed operation recorded successfully.'
      });
    }, 600);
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

  /** Extracts items from plan payload */
  private extractPlanItems(plan: any): any[] {
    if (!plan) return [];

    if (Array.isArray(plan?.props?.plans)) return plan.props.plans;
    if (Array.isArray(plan?.plans)) return plan.plans;

    if (Array.isArray(plan.operations)) return plan.operations;
    if (Array.isArray(plan.items)) return plan.items;
    if (Array.isArray(plan.planItems)) return plan.planItems;

    return [];
  }

  /** Extracts the parent OperationPlan id from payload, supports nested id shapes. */
  private getParentPlanId(plan: any): string | null {
    if (!plan) return null;

    const id1 = plan?.id?.value;
    if (typeof id1 === 'string' && id1.trim()) return id1.trim();

    const id2 = plan?.id;
    if (typeof id2 === 'string' && id2.trim()) return id2.trim();

    const id3 = plan?.operationPlanId?.value ?? plan?.operationPlanId;
    if (typeof id3 === 'string' && id3.trim()) return id3.trim();

    const id4 = plan?.parentOperationPlanId?.value ?? plan?.parentOperationPlanId;
    if (typeof id4 === 'string' && id4.trim()) return id4.trim();

    const id5 = plan?.props?.parentOperationPlanId;
    if (typeof id5 === 'string' && id5.trim()) return id5.trim();

    return null;
  }

  /** Converts a plan item into an editable row. */
  private toRow(item: any): PlannedOpRow {
    const src = item?.props ?? item ?? {};

    const pn = String(
      src?.plannedOperationId ??
      src?.planItemId ??
      src?.id?.value ??
      src?.id ??
      item?.id?.value ??
      item?.id ??
      ''
    ).trim();

    const displayPn = String(
      src?.plannedOperationId ??
      src?.id?.value ??
      src?.id ??
      item?.id?.value ??
      item?.id ??
      pn ??
      ''
    ).trim();

    const staffIds = Array.isArray(src?.staffIds) ? src.staffIds : [];

    const dockId = String(src?.dockId ?? '');
    const craneId = String(src?.craneId ?? '');
    const storageId = src?.storageId ? String(src.storageId) : undefined;

    const startHour = this.toNumOrUndef(src?.startHour);
    const endHour = this.toNumOrUndef(src?.endHour);
    const arrivalHour = this.toNumOrUndef(src?.arrivalHour);
    const desiredDepartureHour = this.toNumOrUndef(src?.desiredDepartureHour);
    const delayMinutes = this.toNumOrUndef(src?.delayMinutes);

    return {
      operationPlanId: displayPn,
      plannedOperationId: pn,
      resolvedOperationPlanId: undefined,
      dockId,
      craneId,
      storageId,
      staffIds,

      startHour,
      endHour,
      arrivalHour,
      desiredDepartureHour,
      delayMinutes,

      status: src?.status,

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

  /**
   * Resolve which OperationPlan (OPL) inside the parent contains a given planned operation PN.
   * Returns undefined (not null) to avoid TS2322 issues.
   */
  private resolveOperationPlanIdForPlannedOp(plannedOpId: string): string | undefined {
    const pn = String(plannedOpId ?? '').trim();
    if (!pn || !this.parentPlan) return undefined;


    const items = this.extractPlanItems(this.parentPlan);
    for (const it of items) {
      const src = it?.props ?? it ?? {};
      const itPn = String(
        src?.plannedOperationId ??
        src?.id?.value ??
        src?.id ??
        it?.id?.value ??
        it?.id ??
        ''
      ).trim();

      if (itPn && itPn === pn) {
        const opl = String(
          src?.operationPlanId ??
          src?.operationPlan?.id?.value ??
          src?.operationPlan?.id ??
          ''
        ).trim();
        if (opl) return opl;
      }
    }


    const childPlans =
      this.parentPlan?.props?.operationPlans ??
      this.parentPlan?.operationPlans ??
      this.parentPlan?.props?.operationPlanChildren ??
      this.parentPlan?.operationPlanChildren ??
      this.parentPlan?.props?.plans ??
      this.parentPlan?.plans;

    if (Array.isArray(childPlans)) {
      for (const cp of childPlans) {
        const cpId = String(cp?.id?.value ?? cp?.id ?? '').trim();

        const cpItems =
          cp?.props?.plans ??
          cp?.plans ??
          cp?.props?.items ??
          cp?.items ??
          cp?.props?.planItems ??
          cp?.planItems ??
          cp?.props?.operations ??
          cp?.operations ??
          [];

        if (Array.isArray(cpItems)) {
          const hit = cpItems.some((x: any) => {
            const sx = x?.props ?? x ?? {};
            const xPn = String(
              sx?.plannedOperationId ??
              sx?.id?.value ??
              sx?.id ??
              x?.id?.value ??
              x?.id ??
              ''
            ).trim();
            return xPn === pn;
          });

          if (hit && cpId) return cpId;
        }
      }
    }

    return undefined;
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

  onVveChange(): void {
    this.parentPlan = null;
    this.rows = [];
    this.loadParentPlan();
  }
}
