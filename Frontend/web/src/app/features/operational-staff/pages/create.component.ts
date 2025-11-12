import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { OperationalStaffService } from '../services/operational-staff.service';
import { CreatingOperationalStaffDto } from '../models/operational-staff.dto';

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
    availability: ['Active', [Validators.required]],
  });

  successMessage: string | null = null;
  errorMessage: string | null = null;

  submit() {
    if (this.form.invalid) return;

    const body = this.form.value as CreatingOperationalStaffDto;

    this.svc.create(body).subscribe({
      next: () => {
        alert('Staff created');
        this.successMessage = 'Staff successfully created!';
        this.errorMessage = null;
        this.form.reset({ availability: 'Active' });
        setTimeout(() => this.router.navigate(['/app/operational-staff']), 1500);
      },
      error: (err) => {
        let msg = 'Error creating staff';
        if (err?.status === 400) {
          msg = err?.error?.message ?? 'Bad request';
        } else if (err?.status === 401 || err?.status === 403) {
          msg = 'Not authorized.';
        } else {
          msg = err?.error?.message ?? msg;
        }

        alert(msg);
        this.errorMessage = msg;
        this.successMessage = null;
      },
    });
  }

  cancel() { this.router.navigate(['/app/operational-staff']); }
}
