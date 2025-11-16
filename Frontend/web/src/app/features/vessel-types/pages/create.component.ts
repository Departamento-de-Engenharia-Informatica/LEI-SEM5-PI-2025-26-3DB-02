import  { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {FormBuilder, FormsModule, ReactiveFormsModule, Validators} from '@angular/forms';
import { Router } from '@angular/router';
import { VesselTypeService } from '../services/vessel-type.service';
import {CreatingVesselTypeDto, wrapName } from '../models/vessel-type.dto';

@Component({
  standalone: true,
  selector: 'app-vessel-type-create',
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './create.component.html',
  styleUrls: ['./create.component.scss']
})
export class VesselTypeCreateComponent {
  private fb = inject(FormBuilder);
  private svc = inject(VesselTypeService);
  protected router = inject(Router);

  // Form group with validators
  form = this.fb.group({
    id: ['', [Validators.required]],
    description: ['', [Validators.required]],
    length: [0, [Validators.required, Validators.min(1)]],
    width: [0, [Validators.required, Validators.min(1)]],
    height: [0, [Validators.required, Validators.min(1)]],
    capacity: [0, [Validators.required, Validators.min(1)]]
  });

  // Loading and error states
  loading = false;
  error: string | null = null;

  // Submit form
  createVesselType() {
    if (this.form.invalid) {
      this.error = 'Please fill in all fields correctly.';
      return;
    }

    const formValues = this.form.value;
    const id = formValues.id?.trim() ?? ''; // Safely access and trim the id
    const description = formValues.description?.trim() ?? ''; // Safely access and trim description
    const { length, width, height, capacity } = formValues;

    this.loading = true;
    this.error = null;

    // Create vessel type
    this.svc.create({
      id: wrapName(id), // Wrap id to match the expected NameDto structure
      description,
      dimension: {length: length ?? 0, width: width ?? 0, height: height ?? 0},  // Encapsulate length, width, height in the dimension object
      maxCapacity: {capacity: capacity ?? 0}            // Encapsulate capacity in maxCapacity object
    }).subscribe({
      next: () => {
        this.loading = false;
        this.router.navigate(['/app/vessel-types']);
      },
      error: err => {
        this.error = this.readError(err);
        this.loading = false;
      }
    });
  }

  private readError(err: any): string {
    return err?.error?.message || 'Request failed. Check API and proxy settings.';
  }

  cancelCreation() {
    this.router.navigate(['/app/vessel-types']);
  }
}


