import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { OperationalStaffService } from '../services/operational-staff.service';
import type { AvailabilityType, UnavailabilityKind, UpdateAvailabilityDto } from '../models/operational-staff.dto';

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

  readonly availabilityOptions: AvailabilityType[] = ['Active','Unavailable','OutOfService'];
  readonly kindOptions: UnavailabilityKind[] = ['Maintenance','ContractLimit','Leave','Training','Other'];

  form = this.fb.group({
    id: ['', [Validators.required]],
    availability: ['Active' as AvailabilityType, [Validators.required]],
    windowStart: [''],
    windowEnd: [''],
    windowReason: [''],
    windowKind: ['Other' as UnavailabilityKind]
  });

  private toIsoUTC(value?: string | null): string | undefined {
    if (!value) return undefined;
    // input type="datetime-local" → local time; converte para UTC ISO
    return new Date(value).toISOString();
  }

  async submit() {
    if (this.form.invalid) return;

    const id = this.form.value.id!;
    const availability = this.form.value.availability as AvailabilityType;

    const startISO = this.toIsoUTC(this.form.value.windowStart);
    const endISO   = this.toIsoUTC(this.form.value.windowEnd);

    let dto: UpdateAvailabilityDto;

    if (availability === 'Active') {
      dto = { availability, window: null }; // limpa janelas
    } else {
      if (!startISO || !endISO) {
        alert('For Unavailable/OutOfService you must provide Start and End.');
        return;
      }
      dto = {
        availability,
        window: {
          start: startISO,
          end: endISO,
          reason: this.form.value.windowReason || 'Unavailability',
          kind: (this.form.value.windowKind as UnavailabilityKind) || 'Other'
        }
      };
    }

    try {
      await firstValueFrom(this.svc.updateAvailability(id, dto));
      alert('Availability updated');
      this.router.navigate(['/operational-staff']);
    } catch (err: any) {
      const msg = err?.error?.message ?? err?.statusText ?? 'Error updating availability';
      alert(msg);
    }
  }

  cancel() { this.router.navigate(['/operational-staff']); }
}
