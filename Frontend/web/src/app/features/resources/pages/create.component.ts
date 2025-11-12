import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ResourceService } from '../services/resource.service';
import { CreatingResourceDTO } from '../models/resource.dto';

@Component({
  selector: 'app-resource-create',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './create.component.html',
  styleUrls: ['./create.component.scss']
})
export class ResourceCreateComponent {
  private fb = inject(FormBuilder);
  private svc = inject(ResourceService);
  private router = inject(Router);

  form = this.fb.group({
    id: ['', [Validators.required, Validators.minLength(3)]],
    name: ['', [Validators.required, Validators.minLength(2)]],
    resourceType: ['', [Validators.required]],
    availabilityType: ['Active', [Validators.required]],   // Active | Inactive | Maintenance
    setupTime: [null, [Validators.min(0)]],
    containersPerHour: [null, [Validators.min(0)]],
    containersPerTrip: [null, [Validators.min(0)]],
    avgSpeedKmPerHour: [null, [Validators.min(0)]],
    unavailabilityWindow: [''],
  });

  submit() {
    if (this.form.invalid) return;

    const body = this.form.value as CreatingResourceDTO;

    this.svc.create(body).subscribe({
      next: () => {
        alert('Resource created');
        this.router.navigate(['/app/resources']);
      },
      error: (err) => {
        if (err?.status === 400) {
          alert(err?.error?.message ?? 'Bad request');
        } else if (err?.status === 401 || err?.status === 403) {
          alert('Not authorized.');
        } else {
          alert(err?.error?.message ?? 'Error creating resource');
        }
      },
    });
  }

  cancel() { this.router.navigate(['/resources']); }
}
