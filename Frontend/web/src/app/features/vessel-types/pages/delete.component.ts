import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { VesselTypeService } from '../services/vessel-type.service';

@Component({
  selector: 'app-vessel-type-delete',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './delete.component.html',
  styleUrls: ['./delete.component.scss'],
})
export class VesselTypeDeleteComponent {
  private fb = inject(FormBuilder);
  private svc = inject(VesselTypeService);
  protected router = inject(Router);

  form = this.fb.group({
    id: ['', [Validators.required]],
  });

  loading = false;
  error: string | null = null;
  success = false;

  deleteVesselType() {
    if (this.form.invalid) {
      this.error = 'Please provide a valid Vessel ID.';
      return;
    }

    const id = (this.form.value.id ?? '').trim();
    if (!id) {
      this.error = 'Please provide a valid Vessel ID.';
      return;
    }

    this.loading = true;
    this.error = null;
    this.success = false;

    const ok = window.confirm(`Are you sure you want to delete vessel type "${id}"?`);
    if (!ok) return;

    this.svc.delete(id).subscribe({
      next: () => {
        this.loading = false;
        this.success = true;
        // Navega para a lista após apagar
        this.router.navigate(['/app/vessel-types']);
      },
      error: err => {
        this.loading = false;
        // Mensagens úteis (404, etc.)
        if (err?.status === 404) {
          this.error = 'Vessel type not found.';
        } else {
          this.error = err?.error?.message || 'Failed to delete vessel type. Please try again.';
        }
      }
    });
  }

  cancelDelete() {
    this.router.navigate(['/app/vessel-types']);
  }
}

