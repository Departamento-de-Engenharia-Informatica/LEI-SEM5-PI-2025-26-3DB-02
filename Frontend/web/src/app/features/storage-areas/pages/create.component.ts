import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { StorageAreaService } from '../services/storage-area.service';
import { DockService } from '../../docks/services/dock.service';  // Import DockService
import { CreatingStorageAreaDto, LocationDto, TeuCapacityDto } from '../models/storage-area.dto';
import { DockDto } from '../../docks/models/dock.dto';  // Import DockDto
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-storage-area-create',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './create.component.html',
  styleUrls: ['./create.component.scss'],
})
export class StorageAreaCreateComponent implements OnInit {
  private fb = inject(FormBuilder);
  private svc = inject(StorageAreaService);
  private router = inject(Router);
  private dockSvc = inject(DockService); // Inject the DockService

  storageTypes: string[] = ['Yard', 'Warehouse'];  // Adjust types if necessary
  docks: DockDto[] = []; // Array to hold docks fetched from the backend
  form!: FormGroup;
  loading = false;
  error: string | null = null;
  success: string | null = null;

  ngOnInit(): void {
    this.form = this.fb.group({
      id: ['', [Validators.required]],             // Storage area ID
      type: ['', [Validators.required]],           // Storage area type
      maximumCapacity: [0, [Validators.required, Validators.min(1)]],  // Maximum Capacity (TEU)
      currentOccupancy: [0, [Validators.required, Validators.min(0)]],  // Current Occupancy (TEU)
      terminalName: ['', [Validators.required]],    // Terminal name for location
      berthCode: ['', [Validators.required]],      // Berth code for location
      complementaryInformation: ['', []],           // Optional notes
      docks: [[], [Validators.required]]            // Docks selection (array)
    });

    // Fetch all docks when the component initializes
    this.dockSvc.listAll().subscribe({
      next: (docks) => {
        this.docks = docks;
      },
      error: () => {
        this.error = 'Failed to load docks.';
      }
    });
  }

  // Add selected dock to the docks list in the form
  addDockToSelection(dockId: string) {
    const docks = this.form.get('docks')?.value as string[]; // Retrieve the current selected docks
    if (!docks.includes(dockId)) {
      docks.push(dockId); // Add the selected dock ID to the array if it's not already selected
      this.form.get('docks')?.setValue(docks); // Update the form value with the new array
    }
  }

  // Remove selected dock from the list
  removeDock(dockId: string) {
    const docks = this.form.get('docks')?.value as string[];
    const index = docks.indexOf(dockId);
    if (index >= 0) {
      docks.splice(index, 1); // Remove the dock ID from the selection list
      this.form.get('docks')?.setValue(docks); // Update the form value with the new array
    }
  }

  createStorageArea() {
    if (this.form.invalid) {
      this.error = 'Please fill in all fields correctly.';
      return;
    }

    const { id, type, maximumCapacity, currentOccupancy, terminalName, berthCode, complementaryInformation, docks } = this.form.value;

    this.loading = true;
    this.error = null;

    const location: LocationDto = {
      terminalName: terminalName.trim(),
      berthCode: berthCode.trim(),
    };

    const maxCapacity: TeuCapacityDto = {
      capacity: maximumCapacity,
    };

    const currentOccupancyDto: TeuCapacityDto = {
      capacity: currentOccupancy,
    };

    // Fetch the detailed dock information for each dockId
    const dockRequests = docks.map((dockId: string) => this.dockSvc.getById(dockId));

    // Use forkJoin to make sure all requests are completed before continuing
    forkJoin<DockDto[]>(dockRequests).subscribe({
      next: (detailedDocks: DockDto[]) => {  // Explicitly typing the response as DockDto[]
        // Log detailed docks to check their structure
        console.log('Detailed Docks:', detailedDocks);

        const fullDocks = detailedDocks.map((dock: DockDto) => {
          return {
            id: dock.id,
            name: dock.name,
            lengthM: dock.lengthM,
            depthM: dock.depthM,
            maxDraftM: dock.maxDraftM,
            location: dock.location,
            availability: dock.availability,
            unavailability: dock.unavailability,
            resources: dock.resources,
            allowedVesselTypes: dock.allowedVesselTypes,
          };
        });

        // Map the type to the correct value (string)
        const storageAreaDto: CreatingStorageAreaDto = {
          id,
          type: type === 'Yard' ? 'Yard' : 'Warehouse',
          maximumCapacity: maxCapacity,
          currentOccupancy: currentOccupancyDto,
          location,
          complementaryInformation: complementaryInformation?.trim(),
          docks: fullDocks,  // Pass the detailed docks here
        };

        // Log the DTO before sending it to the API
        console.log('Creating Storage Area DTO:', storageAreaDto);

        this.svc.create(storageAreaDto).subscribe({
          next: () => {
            this.loading = false;
            this.success = 'Storage area created successfully!';
            this.form.reset();
          },
          error: (err: any) => {
            this.error = err?.error?.message || 'Request failed. Check API and proxy settings.';
            this.loading = false;
          },
        });
      },
      error: (err) => {
        this.loading = false;
        this.error = 'Failed to fetch dock details. Please try again later.';
        console.error('Error fetching dock details:', err);
      },
    });
  }

  cancelCreation() {
    this.form.reset();
  }
}
