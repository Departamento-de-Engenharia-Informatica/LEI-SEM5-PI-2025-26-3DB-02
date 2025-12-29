import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import {OperationsPlansService} from '../services/operation-plans.service';
import {AssociatedPlan, ResourceUtilizationResult} from '../models/operation-plans.dto';

@Component({
  selector: 'app-resource-utilization',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './resource-utilization.component.html',
  styleUrls: ['./resource-utilization.component.scss']
})
export class ResourceUtilizationComponent {
  private service = inject(OperationsPlansService);

  resourceId: string = '';
  resourceType: 'crane' | 'dock' | 'staff' = 'dock';
  startDate: string = '';
  endDate: string = '';
  loading = false;
  result: ResourceUtilizationResult | null = null;

  onAnalyze() {
    if (!this.resourceId || !this.startDate || !this.endDate) return;

    this.loading = true;
    this.result = null;

    this.service.getUtilization({
      resourceId: this.resourceId,
      type: this.resourceType,
      startDate: this.startDate,
      endDate: this.endDate
    }).subscribe({
      next: (data) => {
        this.result = data;
        this.loading = false;

        Swal.fire({
          title: 'Analysis Complete',
          text: `Utilization for ${this.resourceId} calculated successfully.`,
          icon: 'success',
          background: '#0f172a',
          color: '#eaf2ff',
          confirmButtonColor: '#1d4ed8'
        });
      },
      error: (err) => {
        this.loading = false;
        const errorMessage = err.error?.error || err.error?.message || 'Failed to retrieve utilization metrics.';
        Swal.fire({
          title: 'Analysis Error',
          text: errorMessage,
          icon: 'error',
          background: '#1e1b1b',
          color: '#fecaca',
          confirmButtonColor: '#ef4444'
        });
      }
    });
  }

  resetFilters() {
    this.resourceId = '';
    this.resourceType = 'dock';
    this.startDate = '';
    this.endDate = '';
    this.result = null;
  }

  getDuration(plan: AssociatedPlan): number {
    return plan.endHour - plan.startHour;
  }

  formatSchedule(plan: AssociatedPlan): string {
    const baseDate = new Date(plan.targetDay);

    const startDate = new Date(baseDate);
    startDate.setHours(startDate.getHours() + plan.startHour);

    const endDate = new Date(baseDate);
    endDate.setHours(endDate.getHours() + plan.endHour);

    const options: Intl.DateTimeFormatOptions = {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    };

    return `${startDate.toLocaleString('pt-PT', options)} - ${endDate.toLocaleString('pt-PT', options)}`;
  }

  formatDelay(minutes: number): string {
    if (minutes < 60) {
      return `${minutes}m`;
    }
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    return remainingMinutes > 0
      ? `${hours}h ${remainingMinutes}m`
      : `${hours}h`;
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
