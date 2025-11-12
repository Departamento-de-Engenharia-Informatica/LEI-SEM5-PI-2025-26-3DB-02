import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { OperationalStaffService } from '../services/operational-staff.service';
import { ShiftDto, Recurrence } from '../models/operational-staff.dto';

@Component({
  selector: 'app-operational-staff-shifts',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './shifts.component.html',
  styleUrls: ['./shifts.component.scss']
})
export class OperationalStaffShiftsComponent {
  private fb = inject(FormBuilder);
  private svc = inject(OperationalStaffService);
  private router = inject(Router);

  recurrenceOptions: Recurrence[] = ['None', 'Weekly'];

  form = this.fb.group({
    id: ['', [Validators.required, Validators.minLength(5)]],
    start: ['', Validators.required],      // datetime-local
    end: ['', Validators.required],        // datetime-local
    until: [''],                           // datetime-local (opcional)
    recurrence: ['None' as Recurrence, Validators.required],
  });

  successMessage: string | null = null;
  errorMessage: string | null = null;

  private iso(value?: string | null): string | undefined {
    return value ? new Date(value).toISOString() : undefined;
  }

  private buildShift(): ShiftDto | null {
    const start = this.iso(this.form.value.start);
    const end   = this.iso(this.form.value.end);
    if (!start || !end) return null;

    const until = this.iso(this.form.value.until) ?? null;

    return {
      start,
      end,
      until,
      recurrence: (this.form.value.recurrence as Recurrence) || 'None'
    };
  }

  add() {
    this.clearMessages();
    if (this.form.invalid) return;

    const shift = this.buildShift();
    if (!shift) {
      alert('Start and End are required');
      this.errorMessage = 'Start and End are required';
      return;
    }

    this.svc.addShift(this.form.value.id!, shift).subscribe({
      next: () => {
        alert('Shift added');
        this.successMessage = 'Shift added';
        this.form.reset({ recurrence: 'None' });
      },
      error: err => {
        const msg =
          err?.error?.detail ||
          err?.error?.message ||
          err?.message ||
          'Error adding shift';
        alert(msg);
        this.errorMessage = msg;
      },
    });
  }

  remove() {
    this.clearMessages();
    if (this.form.invalid) return;

    const shift = this.buildShift();
    if (!shift) {
      alert('Start and End are required');
      this.errorMessage = 'Start and End are required';
      return;
    }

    const ok = window.confirm('Remove this shift?');
    if (!ok) return;

    this.svc.removeShift(this.form.value.id!, shift).subscribe({
      next: () => {
        alert('Shift removed');
        this.successMessage = 'Shift removed';
        this.form.reset({ recurrence: 'None' });
      },
      error: err => {
        const msg =
          err?.error?.detail ||
          err?.error?.message ||
          err?.message ||
          'Error removing shift';
        alert(msg);
        this.errorMessage = msg;
      },
    });
  }

  back() {
    this.router.navigate(['/app/operational-staff']);
  }

  private clearMessages() {
    this.successMessage = null;
    this.errorMessage = null;
  }
}
