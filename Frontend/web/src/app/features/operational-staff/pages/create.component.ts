import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { OperationalStaffService } from '../services/operational-staff.service';
import {CreatingOperationalStaffDto} from '../models/operational-staff.dto';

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

    const body = this.form.value as CreatingOperationalStaffDto;

    this.svc.create(body).subscribe({
      next: () => {
        alert('Staff created');
        this.router.navigate(['/app/operational-staff']);
      },
      error: (err) => {
        if (err?.status === 400) {
          alert(err?.error?.message ?? 'Bad request');
        } else if (err?.status === 401 || err?.status === 403) {
          alert('Not authorized.');
        } else {
          alert(err?.error?.message ?? 'Error creating staff');
        }
      },
    });
  }

  cancel() { this.router.navigate(['/app/operational-staff']); }
}
