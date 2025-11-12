import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { VesselTypeService } from '../services/vessel-type.service';
import { wrapName, VesselTypeDto } from '../models/vessel-type.dto';
import {of, switchMap, take} from 'rxjs';

@Component({
  selector: 'app-vessel-type-edit',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './edit.component.html',
  styleUrls: ['./edit.component.scss'],
})
export class VesselTypeEditComponent {
  private fb = inject(FormBuilder);
  private svc = inject(VesselTypeService);
  protected router = inject(Router);

  // Reactive form (mesma base do create)
  form = this.fb.group({
    id: ['', [Validators.required]],
    description: [''],
    length: [null as number | null],
    width:  [null as number | null],
    height: [null as number | null],
    capacity: [null as number | null],
  });

  loading = false;
  error: string | null = null;

  updateVesselType() {
    if (this.form.invalid) {
      this.error = 'Please fill in all fields correctly.';
      return;
    }

    const v = this.form.value;
    const id = v.id?.trim() ?? '';
    const description = v.description?.trim() ?? '';
    const { length, width, height, capacity } = v;


    this.loading = true;
    this.error = null;

    // 3) buscar o atual e fundir
    this.svc.getById(id).pipe(
      take(1),
      switchMap(existing => {
        if (!existing) return of(null);

        const dto: VesselTypeDto = {
          id: wrapName(id),
          description: description !== '' ? description : existing.description,
          dimension: {
            length: (typeof length === 'number' && length > 0) ? length : existing.dimension.length,
            width:  (typeof width  === 'number' && width  > 0) ? width  : existing.dimension.width,
            height: (typeof height === 'number' && height > 0) ? height : existing.dimension.height,
          },
          maxCapacity: {
            capacity: (typeof capacity === 'number' && capacity > 0) ? capacity : existing.maxCapacity.capacity
          }
        };

        return this.svc.update(dto);
      })
    ).subscribe({
      next: () => {
        this.loading = false;
        this.router.navigate(['/app/vessel-types']);
      },
      error: err => {
        this.loading = false;
        this.error = err?.error?.message || 'Failed to update vessel type. Please try again.';
      }
    });
  }

  cancelEdit() {
    this.router.navigate(['/app/vessel-types']);
  }
}
