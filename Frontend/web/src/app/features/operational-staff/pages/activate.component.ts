import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { OperationalStaffService } from '../services/operational-staff.service';

@Component({
  selector: 'app-operational-staff-activate',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './activate.component.html',
  styleUrls: ['./activate.component.scss']
})
export class OperationalStaffActivateComponent {
  private fb = inject(FormBuilder);
  private svc = inject(OperationalStaffService);
  private router = inject(Router);

  form = this.fb.group({
    id: ['', [Validators.required]]
  });

  loading = false;
  success: string | null = null;
  error: string | null = null;

  activate() {
    if (this.form.invalid) return;
    this.loading = true;
    this.success = null;
    this.error = null;

    this.svc.activate(this.form.value.id!).subscribe({
      next: () => {
        this.loading = false;
        this.success = 'Staff successfully activated!';
        alert('✅ Staff successfully activated!');
      },
      error: err => {
        this.loading = false;
        const msg =
          err?.error?.detail ||
          err?.error?.message ||
          err?.message ||
          'Error activating staff';
        this.error = msg;
        alert('⚠️ ' + msg);
      },
    });
  }

  deactivate() {
    if (this.form.invalid) return;
    this.loading = true;
    this.success = null;
    this.error = null;

    this.svc.deactivate(this.form.value.id!).subscribe({
      next: () => {
        this.loading = false;
        this.success = 'Staff successfully deactivated!';
        alert('✅ Staff successfully deactivated!');
      },
      error: err => {
        this.loading = false;
        const msg =
          err?.error?.detail ||
          err?.error?.message ||
          err?.message ||
          'Error deactivating staff';
        this.error = msg;
        alert('⚠️ ' + msg);
      },
    });
  }

  back() {
    this.router.navigate(['/app/operational-staff']);
  }
}
