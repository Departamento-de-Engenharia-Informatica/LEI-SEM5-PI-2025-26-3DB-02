import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

import { OperationsPlansService } from '../services/operation-plans.service';
import {
  PlanningAlgorithm,
  VvnWithoutOperationPlan,
  RegeneratePlansResult
} from '../models/operation-plans.dto';

/**
 * Missing Plans
 *
 * This page:
 * - Lists VVNs that do not yet have an associated Operation Plan.
 * - Groups missing VVNs by target day.
 * - Allows regenerating all operation plans for a selected day using a chosen algorithm.
 *
 * Acceptance Criteria:
 * - SPA must show VVNs without plans in a dedicated tab/section.
 * - Operator can trigger regeneration for a day when missing plans exist.
 * - Operator must be warned that regeneration overwrites any existing plans for that day.
 * - System records metadata (creation date, author, algorithm) for regenerated plans (handled by backend).
 */
@Component({
  selector: 'app-missing-plans',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './missing-plans.component.html',
  styleUrls: ['./missing-plans.component.scss']
})
export class MissingPlansComponent {
  /** Service used to call Operation Plans endpoints. */
  private service = inject(OperationsPlansService);

  /** UI state. */
  loading = false;
  searched = false;
  regeneratingDay: string | null = null;

  /** Selected scheduling algorithm for regeneration. */
  selectedAlgorithm: PlanningAlgorithm = 'daily';

  /** Selected day to query missing plans. */
  selectedDay = this.todayIso();

  /** Raw VVNs missing plans returned by the backend. */
  missing: VvnWithoutOperationPlan[] = [];

  /** Grouped view for the UI. */
  missingByDay: Array<{ day: string; vvns: VvnWithoutOperationPlan[] }> = [];

  /** Optional message to display when there are no results for the selected parameters. */
  emptyMessage = 'No missing plans found for the selected parameters.';

  /** Algorithm options for dropdown. */
  algorithmOptions: Array<{ value: PlanningAlgorithm; label: string; hint: string }> = [
    {
      value: 'daily',
      label: 'Daily',
      hint: 'Fast baseline scheduling for day-to-day operation planning.'
    },
    {
      value: 'heuristics',
      label: 'Heuristics',
      hint: 'Improved schedules using heuristics, typically better delays with moderate compute time.'
    },
    {
      value: 'multiple_resources',
      label: 'Multiple Resources',
      hint: 'Designed for medium-to-high complexity scenarios, where parallel resource assignment is critical for performance.'
    },
    {
      value: 'genetic',
      label: 'Genetic',
      hint: 'Exploratory approach, useful when input is diverse or constraints vary widely.'
    }
  ];

  /**
   * Returns the hint text for the currently selected algorithm.
   * Keeps the template clean and avoids unsupported expressions.
   */
  get selectedAlgorithmHint(): string {
    const found = this.algorithmOptions.find(a => a.value === this.selectedAlgorithm);
    return found?.hint ?? '';
  }

  /**
   * Loads VVNs that are missing an Operation Plan for the selected day.
   *
   * Backend:
   * - GET /api/oem/operation-plans/missing?date=YYYY-MM-DD
   */
  loadMissingPlans(): void {
    if (!this.selectedDay || this.selectedDay.trim() === '') {
      Swal.fire({
        title: 'Validation',
        text: 'Please select a valid day (YYYY-MM-DD).',
        icon: 'warning',
        background: '#0f172a',
        color: '#eaf2ff',
        confirmButtonColor: '#1d4ed8'
      });
      return;
    }

    this.loading = true;
    this.searched = true;
    this.missing = [];
    this.missingByDay = [];

    this.service.listMissingPlans(this.selectedDay).subscribe({
      next: (list: VvnWithoutOperationPlan[]) => {
        this.missing = list ?? [];
        this.missingByDay = this.groupByDay(this.missing);
        this.loading = false;
      },
      error: (err: any) => {
        this.loading = false;

        const msg =
          err?.error?.error ||
          err?.error?.message ||
          'Failed to load missing plans. Please try again.';

        Swal.fire({
          title: 'Error',
          text: msg,
          icon: 'error',
          background: '#1e1b1b',
          color: '#fecaca',
          confirmButtonColor: '#ef4444',
          confirmButtonText: 'Ok'
        });
      }
    });
  }

  /**
   * Regenerates all plans for a given day using the selected algorithm.
   * Must warn that this overwrites any existing plans for that day.
   *
   * Backend:
   * - POST /api/oem/operation-plans/regenerate
   * Body:
   * - { date: string, algorithm: PlanningAlgorithm }
   */
  regenerate(day: string): void {
    if (!day || day.trim() === '') return;

    Swal.fire({
      title: 'Regenerate Operation Plans?',
      text:
        `This will overwrite any existing plans for ${day}. ` +
        'This action cannot be undone. Do you want to continue?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, regenerate',
      cancelButtonText: 'Cancel',
      background: '#0f172a',
      color: '#eaf2ff',
      confirmButtonColor: '#1d4ed8',
      cancelButtonColor: '#334155'
    }).then(result => {
      if (!result.isConfirmed) return;

      this.regeneratingDay = day;

      this.service.regeneratePlansForDay({ date: day, algorithm: this.selectedAlgorithm }).subscribe({
        next: (res: RegeneratePlansResult) => {
          this.regeneratingDay = null;

          const target = (res as any)?.targetDay ?? day;
          const alg = String((res as any)?.algorithm ?? this.selectedAlgorithm).toUpperCase();

          Swal.fire({
            title: 'Regenerated',
            text: `Plans for ${target} were regenerated using ${alg}.`,
            icon: 'success',
            background: '#0f172a',
            color: '#eaf2ff',
            confirmButtonColor: '#1d4ed8'
          });

          this.loadMissingPlans();
        },
        error: (err: any) => {
          this.regeneratingDay = null;

          const msg =
            err?.error?.error ||
            err?.error?.message ||
            'Failed to regenerate operation plans. Please try again.';

          Swal.fire({
            title: 'Error',
            text: msg,
            icon: 'error',
            background: '#1e1b1b',
            color: '#fecaca',
            confirmButtonColor: '#ef4444'
          });
        }
      });
    });
  }

  /**
   * Clears current search state.
   */
  reset(): void {
    this.loading = false;
    this.searched = false;
    this.regeneratingDay = null;
    this.missing = [];
    this.missingByDay = [];
    this.selectedAlgorithm = 'daily';
    this.selectedDay = this.todayIso();
  }

  /**
   * Returns total number of missing VVNs across all days.
   */
  totalMissing(): number {
    return this.missingByDay.reduce((acc, g) => acc + g.vvns.length, 0);
  }

  /**
   * Groups VVNs by target day.
   * Backend may return targetDay, if it does not, we fallback to selectedDay.
   */
  private groupByDay(list: VvnWithoutOperationPlan[]): Array<{ day: string; vvns: VvnWithoutOperationPlan[] }> {
    const map = new Map<string, VvnWithoutOperationPlan[]>();

    for (const v of list) {
      const day = (v as any)?.targetDay || this.selectedDay || 'Unknown';
      if (!map.has(day)) map.set(day, []);
      map.get(day)!.push(v);
    }

    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([day, vvns]) => ({
        day,
        vvns: vvns.sort((x, y) => (x.vvnId || '').localeCompare(y.vvnId || ''))
      }));
  }

  /**
   * Returns today's date formatted as YYYY-MM-DD.
   */
  private todayIso(): string {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }
}
