import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ResourceService } from '../services/resource.service';
import { ResourceDTO } from '../models/resource.dto';

@Component({
  standalone: true,
  selector: 'app-resource-edit',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './edit.component.html',
  styleUrls: ['./edit.component.scss']
})
export class ResourceEditComponent {
  private fb = inject(FormBuilder);
  private svc = inject(ResourceService);
  private router = inject(Router);

  // value = o que vem / vai para a API
  // label = o que aparece no dropdown
  resourceTypes = [
    { value: 'Container Crane',  label: 'Container Crane' },
    { value: 'Forklift',         label: 'Forklift' },
    { value: 'Truck',            label: 'Truck' },
    { value: 'RTG',              label: 'RTG' },

    // tipos dos seeds / backend
    { value: 'STS_Crane',        label: 'STS Crane' },
    { value: 'Yard_Crane',       label: 'Yard Crane' },
    { value: 'Terminal_Tractor', label: 'Terminal Tractor' },
    { value: 'Other',            label: 'Other' }
  ];

  windowKinds = ['Maintenance', 'ContractLimit', 'Leave', 'Training', 'Other'];

  // Estado
  resources: ResourceDTO[] = [];
  resourceId: string | null = null;
  resourceSelected: ResourceDTO | null = null;
  isFormModified = false;
  private originalValue: any = null;

  successMessage: string | null = null;
  errorMessage: string | null = null;

  form = this.fb.group({
    id: ['', [Validators.required]],
    name: ['', [Validators.required, Validators.minLength(2)]],
    resourceType: ['', [Validators.required]],
    availabilityType: ['ACTIVE', [Validators.required]],
    qualifications: this.fb.array([]),

    // números com min(0) para impedir negativos
    setupTime: [0, [Validators.min(0)]],
    setupDescription: [''],
    containersPerHour: [0, [Validators.min(0)]],
    containersPerTrip: [0, [Validators.min(0)]],
    avgSpeedKmPerHour: [0, [Validators.min(0)]],

    // unavailability window (edit)
    windowStart: [''],
    windowEnd: [''],
    windowReason: [''],
    windowKind: ['', [Validators.required]],
  });

  // atalho para o template
  get f() {
    return this.form.controls;
  }

  async ngOnInit() {
    this.svc.list().subscribe((resources: ResourceDTO[]) => {
      this.resources = resources;
    });
  }

  /** ISO -> string no formato aceito pelo input datetime-local */
  private toDatetimeLocalInput(iso: string | null | undefined): string {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    const pad = (n: number) => n.toString().padStart(2, '0');
    const year = d.getFullYear();
    const month = pad(d.getMonth() + 1);
    const day = pad(d.getDate());
    const hours = pad(d.getHours());
    const minutes = pad(d.getMinutes());
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  }

  /** true se o campo numérico tiver erro de min (negativo) e já foi tocado */
  hasMinError(controlName: keyof typeof this.form.controls): boolean {
    const c = this.form.get(controlName as string);
    return !!(c && c.touched && c.errors?.['min']);
  }

  /** true se a janela de indisponibilidade tiver end <= start */
  windowRangeInvalid(): boolean {
    const v = this.form.value;

    // Se estiver ACTIVE, não validamos janela
    if (v.availabilityType === 'ACTIVE') return false;

    if (!v.windowStart || !v.windowEnd) return false;

    const start = new Date(v.windowStart as string);
    const end = new Date(v.windowEnd as string);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) return false;

    // inválido quando end <= start (inclui horas iguais)
    return end.getTime() <= start.getTime();
  }

  private mapAvailabilityToBackend(
    front: 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE'
  ): 'Active' | 'Unavailable' | 'OutOfService' {
    switch (front) {
      case 'ACTIVE':
        return 'Active';
      case 'INACTIVE':
        return 'Unavailable';
      case 'MAINTENANCE':
        return 'OutOfService';
    }
  }

  private toUtcIso(local: string | null | undefined): string | null {
    if (!local) return null;
    const d = new Date(local);
    if (isNaN(d.getTime())) return null;
    return d.toISOString();
  }

  onResourceChange(event: Event): void {
    const selectedId = (event.target as HTMLSelectElement).value;
    this.resourceId = selectedId || null;

    if (!selectedId) {
      this.form.reset();
      this.resourceSelected = null;
      this.originalValue = null;
      return;
    }

    this.svc.getById(selectedId).subscribe((resource: ResourceDTO) => {
      this.resourceSelected = resource;

      // Unavailability (primeira janela, se existir)
      const w = resource.unavailabilityWindow?.[0] ?? null;
      const startLocal = this.toDatetimeLocalInput(w?.start as any);
      const endLocal   = this.toDatetimeLocalInput(w?.end as any);

      // kind pode vir como string ou número; usamos string se coincidir
      let kindToUse = 'Maintenance';
      const rawKind = (w as any)?.kind;
      if (typeof rawKind === 'string' && this.windowKinds.includes(rawKind)) {
        kindToUse = rawKind;
      }

      this.form.patchValue({
        id: resource.id ?? '',
        name: resource.name ?? '',
        resourceType: resource.resourceType ?? '',
        availabilityType: resource.availabilityType ?? 'ACTIVE',
        qualifications: resource.qualifications?.map(q => q.id) ?? [],
        setupTime: resource.setupTime ?? null,
        setupDescription: resource.setupDescription ?? '',
        containersPerHour: resource.capacity?.containersPerHour ?? null,
        containersPerTrip: resource.capacity?.containersPerTrip ?? null,
        avgSpeedKmPerHour: resource.capacity?.avgSpeedKmPerHour ?? null,
        windowStart: startLocal,
        windowEnd: endLocal,
        windowReason: w?.reason ?? '',
        windowKind: kindToUse,
      });

      this.originalValue = this.form.getRawValue();
      this.isFormModified = false;
    });
  }

  async submit() {
    this.successMessage = null;
    this.errorMessage = null;

    if (!this.resourceId) {
      this.errorMessage = 'Select a resource first.';
      alert(this.errorMessage);
      return;
    }

    const hasAngularErrors = this.form.invalid;
    const hasWindowError = this.windowRangeInvalid();

    if (hasAngularErrors || hasWindowError) {
      Object.values(this.form.controls).forEach(c => c.markAsTouched());

      this.errorMessage = hasWindowError
        ? 'Unavailability end date/time must be after the start date/time.'
        : 'Please fix validation errors (no negative numbers and all required fields).';

      return;
    }

    const v = this.form.value;

    const originalJson = JSON.stringify(this.originalValue ?? {});
    const currentJson = JSON.stringify(this.form.getRawValue());

    if (originalJson === currentJson) {
      this.errorMessage = 'No changes detected.';
      alert(this.errorMessage);
      return;
    }

    // Availability + unavailability window
    const availabilityFront = v.availabilityType as 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE';
    const availabilityBackend = this.mapAvailabilityToBackend(availabilityFront);

    const unavailStartUtc =
      availabilityBackend === 'Active' ? null : this.toUtcIso(v.windowStart ?? null);
    const unavailEndUtc =
      availabilityBackend === 'Active' ? null : this.toUtcIso(v.windowEnd ?? null);
    const unavailReason =
      availabilityBackend === 'Active'
        ? null
        : (v.windowReason ?? '').trim() || null;

    // Body específico para o backend (inclui Id em maiúscula)
    const body: any = {
      Id: this.resourceId,                       // para o DTO de update
      id: this.resourceId,                       // por segurança / logging
      name: (v.name ?? '').trim(),
      resourceType: v.resourceType ?? '',
      availability: availabilityBackend,

      setupMinutes: v.setupTime ?? null,
      setupDescription: (v.setupDescription ?? '').trim() || null,

      containersPerHour: v.containersPerHour ?? null,
      containersPerTrip: v.containersPerTrip ?? null,
      avgSpeedKmPerHour: v.avgSpeedKmPerHour ?? null,

      unavailStartUtc,
      unavailEndUtc,
      unavailReason,
    };

    try {
      await firstValueFrom(this.svc.edit(this.resourceId, body));
      this.successMessage = 'Resource updated!';
      alert(this.successMessage);
      this.router.navigate(['/resources']);
    } catch (err: any) {
      this.errorMessage =
        err?.error?.message ?? err?.statusText ?? 'Error updating resource';
      alert(this.errorMessage);
    }
  }

  cancel() {
    this.router.navigate(['/resources']);
  }

  onInputChange() {
    this.isFormModified = true;
  }
}
