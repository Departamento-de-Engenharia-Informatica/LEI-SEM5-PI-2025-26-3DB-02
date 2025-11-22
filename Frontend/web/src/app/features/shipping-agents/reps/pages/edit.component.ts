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

    name: [''],               // optional overwrite
    nationality: [''],        // optional overwrite
    org: [''],                // optional overwrite

    scalingRequestId: [''],
    scalingRequestStatus: [''],
    scalingRequestDescription: ['']
  });

  loading = false;
  error: string | null = null;

  // -----------------------------
  //        UPDATE LOGIC
  // -----------------------------
  updateRep() {
    if (this.form.invalid) {
      this.error = 'Please fill the Citizen ID.';
      return;
    }

    const v = this.form.value;
    const citizenId = v.citizenId!.trim();

    this.loading = true;
    this.error = null;

    // 1️⃣ Fetch existing data
    this.svc.getByCitizenId(citizenId).pipe(
      take(1),
      switchMap(existing => {
        if (!existing) return of(null);

        // 2️⃣ Build updated DTO (partial-update semantics)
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

        // 3️⃣ Send update request
        return this.svc.update(citizenId, dto);
      })
    ).subscribe({
      next: () => {
        this.loading = false;
        this.router.navigate(['/app/shipping-agents/reps']);
      },
      error: err => {
        this.loading = false;
        this.error = err?.error?.message || 'Failed to update representative.';
      }
    });
  }

  cancelEdit() {
    this.router.navigate(['/app/shipping-agents/reps']);
  }
}
