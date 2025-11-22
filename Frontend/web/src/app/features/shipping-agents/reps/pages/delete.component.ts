import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ShippingAgentRepService } from '../services/shipping-agent-rep.service';

@Component({
  selector: 'app-rep-delete',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './delete.component.html',
  styleUrls: ['./delete.component.scss']
})
export class RepDeleteComponent {

  private fb = inject(FormBuilder);
  private svc = inject(ShippingAgentRepService);
  protected router = inject(Router);

  form = this.fb.group({
    citizenId: ['', [Validators.required]]
  });

  loading = false;
  error: string | null = null;
  success = false;

  deleteRep() {
    if (this.form.invalid) {
      this.error = 'Please provide a valid Citizen ID.';
      return;
    }

    const id = (this.form.value.citizenId ?? '').trim();
    if (!id) {
      this.error = 'Please provide a valid Citizen ID.';
      return;
    }

    this.loading = true;
    this.error = null;
    this.success = false;

    const ok = window.confirm(`Are you sure you want to delete representative "${id}"?`);
    if (!ok) {
      this.loading = false;
      return;
    }

    this.svc.delete(id).subscribe({
      next: () => {
        this.loading = false;
        this.success = true;

        // redirect after deletion
        setTimeout(() => {
          this.router.navigate(['/app/shipping-agents/reps']);
        }, 800);
      },
      error: err => {
        this.loading = false;

        if (err?.status === 404) {
          this.error = 'Representative not found.';
        } else {
          this.error = err?.error?.message || 'Failed to delete representative. Please try again.';
        }
      }
    });
  }

  cancelDelete() {
    this.router.navigate(['/app/shipping-agents/reps']);
  }
}
