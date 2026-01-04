import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

import { OperationsPlansService } from '../services/operation-plans.service';
import { OperationPlans, OperationPlan } from '../models/operation-plans.dto';

@Component({
  selector: 'app-operation-plans-save',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './save.component.html',
  styleUrls: ['./save.component.scss']
})
export class OperationPlansSaveComponent {
  private service = inject(OperationsPlansService);

  date = '';
  algorithm: 'daily' | 'heuristics' | 'multiple_resources' | 'genetic' = 'daily';

  loading = false;
  data: OperationPlans | null = null;

  public readonly algorithmDisplayNames: Record<string, string> = {
    'daily': 'Daily Schedule',
    'heuristics': 'Heuristics (ATC)',
    'multiple_resources': 'Multiple Resources',
    'genetic': 'Genetic Algorithm'
  };

  getAlgorithmLabel(key: string): string {
    return this.algorithmDisplayNames[key] || key;
  }

  onSave() {
    if (!this.date || !this.algorithm) return;

    this.loading = true;
    this.data = null;

    this.service.save({ date: this.date, algorithm: this.algorithm }).subscribe({
      next: (res) => {
        this.data = res;
        this.loading = false;

        Swal.fire({
          title: 'Saved',
          text: `Operation plans saved with id ${res.id}.`,
          icon: 'success',
          background: '#0f172a',
          color: '#eaf2ff',
          confirmButtonColor: '#1d4ed8'
        });
      },
      error: (err) => {
        this.loading = false;
        const msg = err?.error?.message || err?.error?.error || 'Failed to save preview.';
        Swal.fire({
          title: 'Save error',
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

