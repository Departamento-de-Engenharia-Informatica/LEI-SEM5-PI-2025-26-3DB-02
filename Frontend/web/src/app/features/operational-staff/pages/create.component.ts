import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { OperationalStaffService } from '../services/operational-staff.service';

@Component({
  selector: 'app-operational-staff-create',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './create.component.html',
  styleUrls: ['./create.component.scss']
})
export class OperationalStaffCreateComponent {
  private fb = inject(FormBuilder);
  private svc = inject(OperationalStaffService);
  private router = inject(Router);

  form = this.fb.group({
    id: ['', [Validators.required, Validators.minLength(3)]],
    firstName: ['', [Validators.required, Validators.minLength(2)]],
    lastName: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    phoneNumber: ['', [Validators.required]],
    availability: ['Active', [Validators.required]],   // Active | Unavailable | OutOfService
  });

  submit() {
    if (this.form.invalid) return;
    const dto = { ...this.form.value, qualificationIds: null };
    this.svc.create(dto).subscribe({
      next: () => this.router.navigate(['/operational-staff']),
      error: (err) => {
        const msg = err?.error?.message ?? err?.statusText ?? 'Error creating staff';
        alert(`${msg} (status: ${err?.status ?? 'n/a'})`);
      }
    });
  }

  cancel() { this.router.navigate(['/operational-staff']); }
}
