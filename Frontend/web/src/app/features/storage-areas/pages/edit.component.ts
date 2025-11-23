import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { StorageAreaService } from '../services/storage-area.service';
import { DockService } from '../../docks/services/dock.service';
import { StorageAreaDto, LocationDto, TeuCapacityDto, DockDto } from '../models/storage-area.dto'; // Import DockDto correctly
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
        console.log("Docks loaded:", docks);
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
        docks: this.selectedStorageArea.docks,
      });
    }
  }

  saveStorageArea() {
    if (this.form.invalid) {
      this.errorMessage = 'Please fill in all fields correctly.';
      return;
    }

    const { type, maximumCapacity, currentOccupancy, location, berthCode, complementaryInformation, docks } = this.form.value;

    let id: string;

    if (this.selectedStorageArea) {
      id = this.selectedStorageArea.id;
    } else {
      return; // Ensure there's an id before proceeding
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

    const selectedDockIds = docks;  // The selected dock IDs from the form
    const selectedDocksPromises: Promise<DockDto | undefined>[] = [];

    // Use a 'for' loop to fetch docks by ID
    for (let dock of selectedDockIds) {
      console.log("Dock ID: " + dock.id);  // Log the dock ID as a string
      const dockPromise = this.dockSvc.getById(dock.id).toPromise(); // Fetch dock by ID using DockService
      selectedDocksPromises.push(dockPromise); // Push the promise to the array
    }

    // Wait for all docks to be fetched
    Promise.all(selectedDocksPromises)
      .then((fetchedDocks) => {
        // Filter out undefined docks
        const validDocks = fetchedDocks.filter((dock): dock is DockDto => dock !== undefined);

        // Now, validDocks is an array of DockDto objects
        const storageAreaDto: StorageAreaDto = {
          id,
          type,
          maximumCapacity: maxCapacity,
          currentOccupancy: currentOccupancyDto,
          location: locationDto,
          complementaryInformation: complementaryInformation?.trim(),
          docks: validDocks, // Set the valid docks as full DockDto objects
        };

        console.log(validDocks); // Log the fetched docks to verify

        // Now send the updated storage area DTO to the backend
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
      })
      .catch((error) => {
        this.errorMessage = 'Failed to load docks. Please try again.';
        this.loading = false;
      });
  }

  onDockChange(event: any, dock: { id: string }) {
    const docks = this.form.get('docks')?.value || [];

    console.log("Selected Dock ID: " + dock.id);  // Log the correct dock ID

    // If the checkbox is checked, add the dock's ID to the list
    if (event.target.checked) {
      this.form.get('docks')?.setValue([...docks, dock.id]);
    } else {
      // If the checkbox is unchecked, remove the dock's ID from the list
      this.form.get('docks')?.setValue(docks.filter((id: string) => id !== dock.id));
    }
  }

  cancelEditing() {
    this.form.reset();
    this.router.navigate(['/storage-areas']);
  }
}
