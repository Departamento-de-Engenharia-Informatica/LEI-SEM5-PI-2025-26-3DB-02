import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { OperationalStaffService } from '../services/operational-staff.service';

type Availability = 'Active' | 'Unavailable' | 'OutOfService';
type UnavailabilityKind = 'Maintenance' | 'ContractLimit' | 'Leave' | 'Training' | 'Other';

@Component({
  selector: 'app-operational-staff-availability',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './availability.component.html',
  styleUrls: ['./availability.component.scss']
})
export class OperationalStaffAvailabilityComponent {
  private fb = inject(FormBuilder);
  private svc = inject(OperationalStaffService);
  private router = inject(Router);

  availabilityOptions: Availability[] = ['Active', 'Unavailable', 'OutOfService'];
  kindOptions: UnavailabilityKind[] = ['Maintenance', 'ContractLimit', 'Leave', 'Training', 'Other'];

  form = this.fb.group({
    id: ['', [Validators.required, Validators.minLength(5)]],
    availability: ['Active' as Availability, Validators.required],
    windowStart: [''],
    windowEnd: [''],
    windowReason: [''],
    windowKind: ['Maintenance' as UnavailabilityKind],
  });

  private toUtcIso(s?: string | null): string | undefined {
    if (!s) return undefined;
    const d = new Date(s);
    return isNaN(d.getTime()) ? undefined : d.toISOString();
  }

  submit() {
    if (this.form.invalid) return;

    const id = (this.form.value.id ?? '').toString().trim();
    const availability = this.form.value.availability as Availability;

    let window: {
      start: string; end: string; reason: string; kind: UnavailabilityKind;
    } | null = null;

    if (availability !== 'Active') {
      const startIso = this.toUtcIso(this.form.value.windowStart);
      const endIso = this.toUtcIso(this.form.value.windowEnd);
      const reason = (this.form.value.windowReason ?? '').toString().trim();
      const kind = this.form.value.windowKind as UnavailabilityKind;

      if (!startIso || !endIso || !reason) {
        alert('For Unavailable/OutOfService you must fill Start, End and Reason.');
        return;
      }
      window = { start: startIso, end: endIso, reason, kind };
    } else {
      // Active limpa janelas
      window = null;
    }

    this.svc.setAvailability(id, { availability, window }).subscribe({
      next: () => {
        alert('Availability updated');
        this.router.navigate(['/app/operational-staff']);
      },
      error: err => {
        const status = err?.status;
        if (status === 400 || status === 404) {
          alert(err?.error?.message ?? 'Bad request');
        } else if (status === 401 || status === 403) {
          alert('Not authorized.');
        } else {
          alert(err?.error?.message ?? 'Error updating availability');
        }
      }
    });
  }

  cancel() {
    this.router.navigate(['/app/operational-staff']);
  }
}
