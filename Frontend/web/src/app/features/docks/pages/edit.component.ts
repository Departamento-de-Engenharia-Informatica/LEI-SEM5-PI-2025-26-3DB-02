import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { DockService } from '../services/dock.service';
import { NgForOf, NgIf } from '@angular/common';
import { AvailabilityType, DockDto } from '../models/dock.dto';
import { VesselTypeService } from '../../vessel-types/services/vessel-type.service';
import { ResourceService } from '../../resources/services/resource.service';
import { ResourceDTO } from '../../resources/models/resource.dto';
import { VesselTypeDto } from '../../vessel-types/models/vessel-type.dto';
import { HttpErrorResponse } from '@angular/common/http';
import {UnavailabilityWindowDto} from '../../operational-staff/models/operational-staff.dto';

@Component({
  selector: 'app-dock-edit',
  templateUrl: './edit.component.html',
  standalone: true,
  imports: [NgIf, ReactiveFormsModule, NgForOf],
  styleUrls: ['./edit.component.scss'],
})
export class EditDockComponent implements OnInit {
  private fb = inject(FormBuilder);
  private dockService = inject(DockService);
  private vesselTypeService = inject(VesselTypeService);
  private resourceService = inject(ResourceService);

  form: FormGroup;
  loading = false;
  success: string | null = null;
  error: string | null = null;

  kindOptions: string[] = ['Maintenance', 'ContractLimit', 'Leave', 'Training', 'Other'];  // Options for unavailability reasons
  possibleVesselTypes: VesselTypeDto[] = [];
  possibleResources: ResourceDTO[] = [];
  dockId: string = '';  // ID of the dock to be edited

  // Fetch dock details on component initialization
  ngOnInit() {
    // Fetch vessel types
    this.vesselTypeService.getAll().subscribe(
      (types) => {
        this.possibleVesselTypes = types;
      },
      (_) => {
        this.error = 'Failed to load vessel types';
      }
    );

    // Fetch resources
    this.resourceService.list().subscribe(
      (resources) => {
        this.possibleResources = resources;
      },
      (_) => {
        this.error = 'Failed to load resources';
      }
    );

    // Load dock details
    this.loadDockDetails();
  }

  // Load dock details from the service
  loadDockDetails() {
    this.dockService.getById(this.dockId).subscribe({
      next: (dock: DockDto) => {
        this.form.patchValue(dock);  // Pre-fill the form with dock details
      },
      error: (e: HttpErrorResponse) => {
        this.error = `Error: ${e.message || 'Failed to load dock details'}`;
      },
    });
  }

  constructor() {
    this.form = this.fb.group({
      id: ['', Validators.required],
      name: ['', Validators.required],
      location: this.fb.group({
        terminalName: ['', Validators.required],
        berthCode: ['', Validators.required],
      }),
      availability: ['', Validators.required],
      allowedVesselTypes: this.fb.control<string[]>([]),
      allowedResources: this.fb.control<string[]>([]),
      unavailabilityStart: [''],
      unavailabilityEnd: [''],
      unavailabilityReason: [''],
      unavailabilityKind: [''],
      lengthM: '',
      depthM: '',
      maxDraftM: '',
    });
  }

  get id() {
    return this.form.get('id');
  }

  get name() {
    return this.form.get('name');
  }

  // Check if a vessel type is selected
  hasVesselType(type: string): boolean {
    return this.form.value.allowedVesselTypes.includes(type);
  }

  // Handle toggle for vessel type
  toggleVesselType(type: string, event: Event) {
    const input = event.target as HTMLInputElement;
    const checked = input.checked;

    const allowedVesselTypes = [...(this.form.value.allowedVesselTypes ?? [])];
    const idx = allowedVesselTypes.indexOf(type);
    if (checked && idx === -1) allowedVesselTypes.push(type);
    if (!checked && idx !== -1) allowedVesselTypes.splice(idx, 1);
    this.form.patchValue({ allowedVesselTypes });
  }

  // Check if a resource is selected
  hasResource(type: string): boolean {
    return this.form.value.allowedResources.includes(type);
  }

  // Handle toggle for resource
  toggleResource(type: string, event: Event) {
    const input = event.target as HTMLInputElement;
    const checked = input.checked;

    const allowedResources = [...(this.form.value.allowedResources ?? [])];
    const idx = allowedResources.indexOf(type);
    if (checked && idx === -1) allowedResources.push(type);
    if (!checked && idx !== -1) allowedResources.splice(idx, 1);
    this.form.patchValue({ allowedResources });
  }

  // Submit form to update dock details
  submit() {
    if (this.form.invalid) {
      this.error = 'Please fix the form errors.';
      this.success = null;
      return;
    }

    const f = this.form.value;

    const availability: AvailabilityType = ['Active', 'Unavailable', 'OutOfService'].includes(f.availability?.trim() ?? '')
      ? f.availability?.trim() as AvailabilityType
      : 'Active';

    // Build the payload
    const vesselTypes: VesselTypeDto[] = (f.allowedVesselTypes ?? []).map((type: string) => ({
      id: { firstName: type, lastName: '' },
      description: type,
      dimension: { length: 0, width: 0, height: 0 },
      maxCapacity: { capacity: 0 },
    }));

    const resources = (f.allowedResources ?? []).map((type: string) => ({
      id: { firstName: type, lastName: '' },
      description: type,
      capacity: 0,
    }));

    let unavailability: UnavailabilityWindowDto | undefined;
    if (availability === 'Unavailable') {
      unavailability = {
        start: f.unavailabilityStart,
        end: f.unavailabilityEnd,
        reason: f.unavailabilityReason,
        kind: f.unavailabilityKind,
      };
    }

    const payload: DockDto = {
      id: f.id.trim(),
      name: {
        firstName: f.name.trim(),
        lastName: '',
      },
      location: {
        terminalName: f.location.terminalName.trim(),
        berthCode: f.location.berthCode.trim(),
      },
      availability,
      allowedVesselTypes: vesselTypes,
      resources: resources,
      lengthM: f.lengthM ?? 0,
      depthM: f.depthM ?? 0,
      maxDraftM: f.maxDraftM ?? 0,
    };

    if (unavailability) {
      payload.unavailability = unavailability;
    }

    this.loading = true;
    this.error = null;
    this.success = null;

    // Call service to update the dock
    this.dockService.update(f.id, payload).subscribe({
      next: () => {
        this.success = 'Dock updated successfully!';
        this.loading = false;
        this.resetForm();
      },
      error: (err) => {
        this.error = `Error: ${err.message || 'Unknown error'}`;
        this.loading = false;
      },
    });
  }

  trackById(index: number, item: VesselTypeDto): string {
    return item.id.firstName;
  }

  trackResourceById(index: number, item: any): string {
    return item.id.firstName;
  }

  resetForm() {
    this.form.reset({
      id: '',
      name: '',
      location: { terminalName: '', berthCode: '' },
      availability: '',
      allowedVesselTypes: [],
      allowedResources: [],
      unavailabilityStart: '',
      unavailabilityEnd: '',
      unavailabilityReason: '',
      unavailabilityKind: '',
    });
    this.error = null;
    this.success = null;
  }

  idError(): string {
    if (!this.id) return '';
    if (this.id.hasError('required')) return 'Dock ID is required.';
    return '';
  }

  nameError(): string {
    if (!this.name) return '';
    if (this.name.hasError('required')) return 'Dock Name is required.';
    return '';
  }
}
