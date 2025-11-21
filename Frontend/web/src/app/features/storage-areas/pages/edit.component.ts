import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { StorageAreaService } from '../services/storage-area.service';
import { DockService } from '../../docks/services/dock.service';
import { StorageAreaDto, LocationDto, TeuCapacityDto } from '../models/storage-area.dto';
import { DockDto } from '../../docks/models/dock.dto';
import { forkJoin } from 'rxjs';
import { FormsModule } from '@angular/forms';  // Import FormsModule for ngModel

@Component({
  selector: 'app-storage-area-edit',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],  // Add FormsModule here
  templateUrl: './edit.component.html',
  styleUrls: ['./edit.component.scss'],
})
export class StorageAreaEditComponent implements OnInit {
  private fb = inject(FormBuilder);
  private svc = inject(StorageAreaService);
  private router = inject(Router);
  private dockSvc = inject(DockService);

  form!: FormGroup;
  storageAreas: StorageAreaDto[] = [];
  selectedStorageArea: StorageAreaDto | null = null;
  docks: DockDto[] = [];
  errorMessage: string | null = null;
  success: string | null = null;
  loading = false;

  ngOnInit(): void {
    this.svc.getAll().subscribe({
      next: (areas) => {
        this.storageAreas = areas;
        if (this.selectedStorageArea) {
          this.patchFormWithSelectedArea();
        }
      },
      error: () => {
        this.errorMessage = 'Failed to load storage areas.';
      }
    });

    this.dockSvc.listAll().subscribe({
      next: (docks) => {
        this.docks = docks;
      },
      error: () => {
        this.errorMessage = 'Failed to load docks.';
      }
    });

    this.form = this.fb.group({
      id: [{ value: '', disabled: true }, [Validators.required]],
      type: ['', [Validators.required]],
      maximumCapacity: this.fb.group({
        capacity: [0, [Validators.required, Validators.min(1)]],
      }),
      currentOccupancy: this.fb.group({
        capacity: [0, [Validators.required, Validators.min(0)]],
      }),
      location: ['', [Validators.required]],
      berthCode: ['', [Validators.required]],
      complementaryInformation: [''],
      docks: [[], [Validators.required]]
    });
  }

  selectStorageArea(area: StorageAreaDto) {
    this.selectedStorageArea = area;
    this.patchFormWithSelectedArea();
  }

  patchFormWithSelectedArea() {
    if (this.selectedStorageArea) {
      this.form.patchValue({
        id: this.selectedStorageArea.id,
        type: this.selectedStorageArea.type,
        maximumCapacity: { capacity: this.selectedStorageArea.maximumCapacity.capacity },
        currentOccupancy: { capacity: this.selectedStorageArea.currentOccupancy.capacity },
        location: this.selectedStorageArea.location.terminalName,
        berthCode: this.selectedStorageArea.location.berthCode,
        complementaryInformation: this.selectedStorageArea.complementaryInformation || '',
        docks: this.selectedStorageArea.docks.map(dock => dock.id),
      });
    }
  }

  saveStorageArea() {
    if (this.form.invalid) {
      this.errorMessage = 'Please fill in all fields correctly.';
      return;
    }

    const { type, maximumCapacity, currentOccupancy, location, berthCode, complementaryInformation, docks } = this.form.value;

    let id;

    if (this.selectedStorageArea) {
      id = this.selectedStorageArea.id;
    } else {
      return;
    }

    this.loading = true;
    this.errorMessage = null;

    const locationDto: LocationDto = {
      terminalName: location.trim(),
      berthCode: berthCode.trim(),
    };

    const maxCapacity: TeuCapacityDto = {
      capacity: maximumCapacity.capacity,
    };

    const currentOccupancyDto: TeuCapacityDto = {
      capacity: currentOccupancy.capacity,
    };

    const selectedDocks = this.docks.filter(dock => docks.includes(dock.id));

    const storageAreaDto: StorageAreaDto = {
      id,
      type,
      maximumCapacity: maxCapacity,
      currentOccupancy: currentOccupancyDto,
      location: locationDto,
      complementaryInformation: complementaryInformation?.trim(),
      docks: selectedDocks,
    };

    this.svc.update(id, storageAreaDto).subscribe({
      next: () => {
        this.loading = false;
        this.success = 'Storage area updated successfully!';
        this.form.reset();
        this.router.navigate(['/storage-areas']);
      },
      error: (err: any) => {
        this.errorMessage = err?.error?.message || 'Request failed. Check API and proxy settings.';
        this.loading = false;
      },
    });
  }

  cancelEditing() {
    this.form.reset();
    this.router.navigate(['/storage-areas']);
  }
}
