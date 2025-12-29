import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

import { OperationsPlansService } from '../services/operation-plans.service';
import { OperationPlans } from '../models/operation-plans.dto';

@Component({
  selector: 'app-operation-plans-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './operation-plans-list.component.html',
  styleUrls: ['./operation-plans-list.component.scss']
})
export class OperationPlansListComponent {
  private service = inject(OperationsPlansService);

  /** Bound to template */
  startDate = '';
  endDate = '';
  loading = false;

  /** Result list */
  plans: OperationPlans[] = [];

  onSearch(): void {
    if (!this.startDate || !this.endDate) return;

    this.loading = true;
    this.plans = [];

    this.service
      .listOperationPlans(this.startDate, this.endDate)
      .subscribe({
        next: (plans) => {
          this.plans = plans;
          this.loading = false;

          Swal.fire({
            title: 'Plans Loaded',
            text: `${plans.length} operation plans retrieved.`,
            icon: 'success',
            background: '#0f172a',
            color: '#eaf2ff',
            confirmButtonColor: '#1d4ed8'
          });
        },
        error: (err) => {
          this.loading = false;

          Swal.fire({
            title: 'Error',
            text:
              err?.error?.error ||
              err?.error?.message ||
              'Failed to load operation plans.',
            icon: 'error',
            background: '#1e1b1b',
            color: '#fecaca',
            confirmButtonColor: '#ef4444'
          });
        }
      });
  }

  reset(): void {
    this.startDate = '';
    this.endDate = '';
    this.plans = [];
  }

  formatDelay(minutes: number): string {
    if (minutes < 60) return `${minutes}m`;
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m ? `${h}h ${m}m` : `${h}h`;
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'SCHEDULED':
        return 'badge-status scheduled';
      case 'STARTED':
        return 'badge-status started';
      case 'COMPLETED':
        return 'badge-status completed';
      case 'DELAYED':
        return 'badge-status delayed';
      default:
        return 'badge-status muted';
    }
  }
}
