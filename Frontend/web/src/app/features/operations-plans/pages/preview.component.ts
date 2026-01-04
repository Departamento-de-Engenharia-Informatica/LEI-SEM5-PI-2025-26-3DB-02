import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

import { OperationsPlansService } from '../services/operation-plans.service';
import { OperationPlans, OperationPlan } from '../models/operation-plans.dto';

@Component({
  selector: 'app-operation-plans-preview',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './preview.component.html',
  styleUrls: ['./preview.component.scss']
})
export class OperationPlansPreviewComponent {
  private service = inject(OperationsPlansService);

  date = '';
  algorithm: 'daily' | 'heuristics' | 'multiple_resources' | 'genetic' = 'daily';

  public readonly algorithmDisplayNames: Record<string, string> = {
    'daily': 'Daily Schedule',
    'heuristics': 'Heuristics (ATC)',
    'multiple_resources': 'Multiple Resources',
    'genetic': 'Genetic Algorithm'
  };

  getAlgorithmLabel(key: string): string {
    return this.algorithmDisplayNames[key] || key;
  }

  loading = false;
  data: OperationPlans | null = null;

  onPreview() {
    if (!this.date || !this.algorithm) return;

    this.loading = true;
    this.data = null;

    this.service.preview({ date: this.date, algorithm: this.algorithm }).subscribe({
      next: (res) => {
        this.data = res;
        this.loading = false;

        Swal.fire({
          title: 'Preview ready',
          text: `Generated ${res.plans?.length ?? 0} operations for ${res.targetDay}.`,
          icon: 'success',
          background: '#0f172a',
          color: '#eaf2ff',
          confirmButtonColor: '#1d4ed8'
        });
      },
      error: (err) => {
        this.loading = false;
        const msg = err?.error?.message || err?.error?.error || 'Failed to generate preview.';
        Swal.fire({
          title: 'Preview error',
          text: msg,
          icon: 'error',
          background: '#1e1b1b',
          color: '#fecaca',
          confirmButtonColor: '#ef4444'
        });
      }
    });
  }

  reset() {
    this.date = '';
    this.algorithm = 'daily';
    this.data = null;
  }

  trackByPlanId(_: number, p: OperationPlan) {
    return p.id;
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'SCHEDULED': return 'badge-status scheduled';
      case 'STARTED': return 'badge-status started';
      case 'COMPLETED': return 'badge-status completed';
      case 'DELAYED': return 'badge-status delayed';
      default: return 'badge-status muted';
    }
  }
}
