import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ShippingAgentRepService } from '../services/shipping-agent-rep.service';
import { NameDto, ShippingAgentRepDto, wrapName, wrapScalingRequest } from '../models/shipping-agent-rep.dto';
import { switchMap, take, of } from 'rxjs';

@Component({
  selector: 'app-rep-edit',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './edit.component.html',
  styleUrls: ['./edit.component.scss']
})
export class RepEditComponent {

  private fb = inject(FormBuilder);
  private svc = inject(ShippingAgentRepService);
  protected router = inject(Router);

  form = this.fb.group({
    citizenId: ['', Validators.required],

    name: [''],
    nationality: [''],
    org: [''],

    scalingRequestId: [''],
    scalingRequestStatus: [''],
    scalingRequestDescription: ['']
  });

  loading = false;
  error: string | null = null;
  success: string | null = null;

  updateRep() {
    if (this.form.invalid) {
      this.error = 'Please fill the Citizen ID.';
      return;
    }

    const v = this.form.value;
    const citizenId = v.citizenId!.trim();

    this.loading = true;
    this.error = null;
    this.success = null;

    this.svc.getByCitizenId(citizenId).pipe(
      take(1),
      switchMap(existing => {
        if (!existing) return of(null);

        const dto: ShippingAgentRepDto = {
          citizenId: existing.citizenId,

          name: v.name?.trim()
            ? wrapName(v.name)
            : existing.name,

          nationality: v.nationality?.trim()
            ? v.nationality.trim()
            : existing.nationality,

          org: v.org?.trim()
            ? { entityID: v.org.trim() }
            : existing.org,

          scalingRequest: {
            id: v.scalingRequestId?.trim()
              ? v.scalingRequestId.trim()
              : existing.scalingRequest.id,

            status: v.scalingRequestStatus?.trim()
              ? v.scalingRequestStatus.trim()
              : existing.scalingRequest.status,

            description: v.scalingRequestDescription?.trim()
              ? v.scalingRequestDescription.trim()
              : existing.scalingRequest.description
          }
        };

        return this.svc.update(citizenId, dto);
      })
    ).subscribe({
      next: () => {
        this.loading = false;
        this.success = 'Representative updated successfully!';

        setTimeout(() => {
          this.success = null;
          this.router.navigate(['/app/shipping-agents/reps']);
        }, 1200);
      },
      error: err => {
        this.loading = false;
        this.error = err?.error?.message || 'Failed to update representative.';

        setTimeout(() => this.error = null, 3000);
      }
    });
  }

  cancelEdit() {
    this.router.navigate(['/app/shipping-agents/reps']);
  }
}
