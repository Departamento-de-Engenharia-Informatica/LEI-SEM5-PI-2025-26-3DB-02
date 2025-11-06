import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { OperationalStaffService } from '../services/operational-staff.service';
import type { ShiftDto, Recurrence } from '../models/operational-staff.dto';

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

  readonly recurrenceOptions: Recurrence[] = ['None','Weekly'];

  form = this.fb.group({
    id: ['', [Validators.required]],
    start: ['', [Validators.required]],
    end:   ['', [Validators.required]],
    until: [''],
    recurrence: ['None' as Recurrence]
  });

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
    if (this.form.invalid) return;
    const shift = this.buildShift();
    if (!shift) { alert('Start and End are required'); return; }

    this.svc.addShift(this.form.value.id!, shift).subscribe({
      next: () => alert('Shift added'),
      error: (err) => alert(err?.error?.message ?? 'Error adding shift')
    });
  }

  remove() {
    if (this.form.invalid) return;
    const shift = this.buildShift();
    if (!shift) { alert('Start and End are required'); return; }

    const ok = window.confirm('Remove this shift?');
    if (!ok) return;

    this.svc.removeShift(this.form.value.id!, shift).subscribe({
      next: () => alert('Shift removed'),
      error: (err) => alert(err?.error?.message ?? 'Error removing shift')
    });
  }

  back() { this.router.navigate(['/operational-staff']); }
}
