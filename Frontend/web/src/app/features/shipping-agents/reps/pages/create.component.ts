import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ShippingAgentRepService } from '../services/shipping-agent-rep.service';

import {
  wrapName,
  wrapScalingRequest,
  wrapCitizenId,
  wrapOrg,
  CreateShippingAgentRepDto
} from '../models/shipping-agent-rep.dto';

@Component({
  standalone: true,
  selector: 'app-rep-create',
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './create.component.html',
  styleUrls: ['./create.component.scss']
})
export class CreateRepComponent {

  private fb = inject(FormBuilder);
  private svc = inject(ShippingAgentRepService);
  protected router = inject(Router);

  loading = false;
  error: string | null = null;
  success: string | null = null;   // <-- added

  form = this.fb.group({
    citizenId: ['', [Validators.required]],
    name: ['', [Validators.required, Validators.pattern(/^\s*\S+(?:\s+\S+)+\s*$/)]],
    nationality: ['', [Validators.required]],
    scalingDescription: ['', [Validators.required]],
    scalingStatus: ['', [Validators.required]],
    org: ['', [Validators.required, Validators.pattern(/^\d{9}$/)]],
    id: ['']
  });

  createRep() {
    if (this.form.invalid) {
      this.error = 'Please fill in all fields correctly.';
      return;
    }

    const f = this.form.value;

    const dto: CreateShippingAgentRepDto = {
      citizenId: wrapCitizenId(f.citizenId!),
      name: wrapName(f.name!),
      nationality: f.nationality!.trim(),
      scalingRequest: wrapScalingRequest(f.scalingDescription!, f.scalingStatus!, f.id!),
      org: wrapOrg(f.org!)
    };

    this.loading = true;
    this.error = null;

    this.svc.create(dto).subscribe({
      next: () => {
        this.loading = false;
        this.success = 'Representative created successfully!';  // <-- added
        this.form.reset();                                      // <-- optional
      },
      error: err => {
        this.error = err?.error?.message || 'Request failed. Check API and proxy settings.';
        this.loading = false;
      }
    });
  }

  cancelCreation() {
    this.router.navigate(['/app/shipping-agent/reps']);
  }
}
