import { Component, inject, OnInit } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators
} from '@angular/forms';
import { DockService } from '../services/dock.service';
import { VesselTypeService } from '../../vessel-types/services/vessel-type.service';
import { ResourceService } from '../../resources/services/resource.service';
import {AvailabilityType, DockDto} from '../models/dock.dto';
import {CreatingResourceForDockDTO, ResourceDTO} from '../../resources/models/resource.dto';
import { VesselTypeDto } from '../../vessel-types/models/vessel-type.dto';
import { UnavailabilityWindowDto } from '../../operational-staff/models/operational-staff.dto';
import { NgForOf, NgIf } from '@angular/common';
import {HttpErrorResponse} from '@angular/common/http';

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
  created: DockDto | null = null;
  kindOptions: string[] = ['Maintenance', 'ContractLimit', 'Leave', 'Training', 'Other'];
  possibleVesselTypes: VesselTypeDto[] = [];
  possibleResources: ResourceDTO[] = [];
  docks: DockDto[] = [];
  dockId: string = '';  // Dock ID to be edited

  ngOnInit() {
    this.dockService.listAll().subscribe({
      next: (docks) => {
        this.docks = docks;
      },
      error: (_) => {
        this.error = 'Failed to load docks';
      },
    });

    this.vesselTypeService.getAll().subscribe({
      next: (types) => {
        this.possibleVesselTypes = types;
      },
      error: (_) => {
        this.error = 'Failed to load vessel types';
      },
    });

    this.resourceService.list().subscribe({
      next: (resources) => {
        this.possibleResources = resources;
      },
      error: (_) => {
        this.error = 'Failed to load resources';
      },
    });
  }

  trackById(_: number, item: VesselTypeDto): string {
    return item.id.firstName;
  }

  trackResourceById(_: number, item: any): string {
    return item.id.firstName;
  }

  onDockSelect(event: Event) {
    const target = event.target as HTMLSelectElement;
    const dockId = target.value;
    this.dockId = dockId;
    this.loadDockDetails(dockId);
  }

  loadDockDetails(dockId: string) {
    this.dockService.getById(dockId).subscribe({
      next: (dock: DockDto) => {
        this.form.patchValue(dock);
      },
      error: (e: HttpErrorResponse) => {
        this.error = `Error: ${e.message || 'Failed to load dock details'}`;
      },
    });
  }

  constructor() {
    this.form = this.fb.group({
      id: ['', Validators.required],
      name: ['', Validators.required, twoNamesValidator()],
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

  hasVesselType(type: string): boolean {
    return this.form.value.allowedVesselTypes.includes(type);
  }

  toggleVesselType(typeFirstName: string, typeSecondName: string, event: Event) {
    const input = event.target as HTMLInputElement;
    const checked = input.checked;

    const allowedVesselTypes = [...(this.form.value.allowedVesselTypes ?? [])];
    const vesselTypeId = typeFirstName + ' ' + typeSecondName;

    const idx = allowedVesselTypes.findIndex((type: string) => type === vesselTypeId);
    if (checked && idx === -1) {
      allowedVesselTypes.push(vesselTypeId);
    }

    if (!checked && idx !== -1) {
      allowedVesselTypes.splice(idx, 1);
    }

    this.form.patchValue({ allowedVesselTypes });
  }

  hasResource(type: string | null | undefined): boolean {
    return this.form.value.allowedResources.includes(type);
  }

  toggleResource(type: string | null | undefined, event: Event) {
    const input = event.target as HTMLInputElement;
    const checked = input.checked;

    const allowedResources = [...(this.form.value.allowedResources ?? [])];
    const idx = allowedResources.indexOf(type);
    if (checked && idx === -1) allowedResources.push(type);
    if (!checked && idx !== -1) allowedResources.splice(idx, 1);
    this.form.patchValue({ allowedResources });
  }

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

    if (availability === 'Unavailable' && (!f.unavailabilityStart || !f.unavailabilityEnd || !f.unavailabilityReason || !f.unavailabilityKind)) {
      this.error = 'Unavailability details are required when the availability is set to "Unavailable".';
      this.success = null;
      return;
    }

    const filteredVesselTypes = this.possibleVesselTypes.filter(vesselType =>
      f.allowedVesselTypes.includes(vesselType.id.firstName + ' ' + vesselType.id.lastName)
    );

    const filteredResources = this.possibleResources.filter(resource =>
      f.allowedResources.includes(resource.id)
    );

    let unavailability: UnavailabilityWindowDto | undefined;
    if (availability === 'Unavailable') {
      unavailability = {
        start: f.unavailabilityStart,
        end: f.unavailabilityEnd,
        reason: f.unavailabilityReason,
        kind: f.unavailabilityKind,
      };
    }

    const nameParts = f.name.trim().split(' ');
    const firstName = nameParts[0];
    const lastName = nameParts[1] || '';

    Promise.all([Promise.resolve(filteredVesselTypes), Promise.all(filteredResources)]).then(([vesselTypes, resources]) => {
      const payload: DockDto = {
        id: f.id.trim(),
        name: {
          firstName: firstName,
          lastName: lastName,
        },
        location: {
          terminalName: f.location.terminalName.trim(),
          berthCode: f.location.berthCode.trim(),
        },
        availability: availability,
        unavailability: unavailability,
        allowedVesselTypes: vesselTypes.map((type: VesselTypeDto) => ({
          id: type.id,
          description: type.description,
          dimension: type.dimension,
          maxCapacity: type.maxCapacity
        })),
        resources: resources.map((resource: CreatingResourceForDockDTO) => ({
          id: resource.id,
          name: resource.name,
          active: resource.active,
          resourceType: resource.resourceType,
          availability: resource.availabilityType === 'ACTIVE' ? 'Active' :
            resource.availabilityType === 'INACTIVE' ? 'Unavailable' :
              resource.availabilityType === 'MAINTENANCE' ? 'OutOfService' :
                'Active',
          setupMinutes: resource.setupMinutes ?? null,
          setupDescription: resource.setupDescription ?? null,
          containersPerHour: resource.containersPerHour ?? null,
          containersPerTrip: resource.containersPerTrip ?? null,
          avgSpeedKmPerHour: resource.avgSpeedKmPerHour ?? null,
          unavailStartUtc: resource.unavailStartUtc ?? null,
          unavailEndUtc: resource.unavailEndUtc ?? null,
          unavailReason: resource.unavailReason ?? null,
          qualifications: resource.qualifications ?? [],
        })),
        lengthM: f.lengthM ?? 0,
        depthM: f.depthM ?? 0,
        maxDraftM: f.maxDraftM ?? 0,
      };

      if (unavailability) {
        payload.unavailability = unavailability;
      }
      console.log('Mapped Payload:', payload);

      this.loading = true;
      this.error = null;
      this.success = null;
      this.created = null;

      this.dockService.update(f.id, payload).subscribe({
        next: dock => {
          this.created = dock;
          alert('Dock updated successfully!');
          this.success = 'Dock updated successfully!';
          this.loading = false;
          this.resetForm();
        },
        error: (err) => {
          const errorMessage = this.formatErrorMessage(err);
          alert(errorMessage);
          console.error('Error response:', err);
          this.loading = false;
        }
      });
    }).catch((err) => {
      console.error('Error fetching Vessel Types:', err);
      this.loading = false;
    });
  }

  resetForm() {
    this.form.reset({
      id: '',
      name: '',
      location: { terminalName: '', berthCode: '' },
      availability: '',
      allowedVesselTypes: [],
      resources: [],
      lengthM: '',
      depthM: '',
      maxDraftM: '',
    });
    this.error = null;
    this.success = null;

    const allowedVesselTypesControl = this.form.get('allowedVesselTypes');
    if (allowedVesselTypesControl) {
      allowedVesselTypesControl.setValue([]);
    }
    const allowedResourcesControl = this.form.get('allowedResources');
    if (allowedResourcesControl) {
      allowedResourcesControl.setValue([]);
    }
  }
  private formatErrorMessage(err: any): string {
    if (err && err.message) {
      return err.message;
    } else if (err && err.error && err.error.message) {
      return err.error.message;
    } else {
      return 'An unknown error occurred.';
    }
  }
}

export function twoNamesValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const name = control.value;
    if (name && name.trim().split(' ').length === 2) {
      return null;
    }
    return { twoNamesRequired: true };
  };
}
