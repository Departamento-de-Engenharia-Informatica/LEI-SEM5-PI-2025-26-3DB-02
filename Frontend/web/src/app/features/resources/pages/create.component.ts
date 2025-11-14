import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ResourceService } from '../services/resource.service';
import { CreatingResourceDTO, QualificationDTO } from '../models/resource.dto';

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

  resourceTypes = ['Container Crane', 'Forklift', 'Truck', 'RTG'];

  docks = [
    { id: 'D1', name: 'Dock 1' },
    { id: 'D2', name: 'Dock 2' },
    { id: 'D3', name: 'Dock 3' }
  ];

  qualifications = [
    { id: 'Q-RTG-OP', description: 'RTG Operator' },
    { id: 'Q-STS-OP', description: 'STS Crane Operator' },
    { id: 'Q-TRK-DRV', description: 'Truck Driver' }
  ];

  windowKinds = ['Maintenance', 'ContractLimit', 'Leave', 'Training', 'Other'];

  // Formulário da UI (shape "frontend")
  form = this.fb.group({
    name: ['', [Validators.required, Validators.pattern(/^(\S+)\s+(\S+).*/)]],
    resourceType: ['', [Validators.required]],
    availabilityType: ['ACTIVE', [Validators.required]],

    setupTime: [null, [Validators.min(0)]],
    setupDescription: [''],

    containersPerHour: [null, [Validators.min(0)]],
    containersPerTrip: [null, [Validators.min(0)]],
    avgSpeedKmPerHour: [null, [Validators.min(0)]],

    dockId: ['', [Validators.required]],

    qualifications: this.fb.control<string[]>([]),

    windowStart: [''],
    windowEnd: [''],
    windowReason: [''],
    windowKind: ['Maintenance'],
  });

  loading = false;
  errorMessage: string | null = null;
  successMessage: string | null = null;

  // atalho para o template
  get f() {
    return this.form.controls;
  }

  /** true se o campo numérico tiver erro de min (negativo) e já foi tocado */
  hasMinError(controlName: keyof typeof this.form.controls): boolean {
    const c = this.form.get(controlName as string);
    return !!(c && c.touched && c.errors?.['min']);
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

  private readError(err: any): string {
    return err?.error?.message || err?.message || 'Error creating resource';
  }

  hasQualification(qualification: { id: string }): boolean {
    return (this.form.value.qualifications ?? []).includes(qualification.id);
  }

  toggleQualification(qualification: { id: string; description: string }, event: Event) {
    const target = event.target as HTMLInputElement;
    const checked = target.checked;

    const current = [...(this.form.value.qualifications ?? [])];
    const idx = current.indexOf(qualification.id);

    if (checked && idx === -1) current.push(qualification.id);
    if (!checked && idx !== -1) current.splice(idx, 1);

    this.form.patchValue({ qualifications: current });
  }

  resetForm() {
    this.form.reset();

    this.form.patchValue({
      availabilityType: 'ACTIVE',
      windowKind: 'Maintenance',
      qualifications: [],
    });

    this.successMessage = null;
    this.errorMessage = null;
  }

  submit() {
    this.errorMessage = null;
    this.successMessage = null;

    if (this.form.invalid) {
      // mensagem amigável quando há campos inválidos (inclui negativos)
      this.errorMessage = 'Please fix validation errors (no negative numbers and all required fields).';
      // marca todos como touched para aparecerem as mensagens
      Object.values(this.form.controls).forEach(c => c.markAsTouched());
      return;
    }

    const v = this.form.value;

    // 1) Qualificações -> array de { id, description }
    const qualificationsWithDescription: QualificationDTO[] =
      (v.qualifications ?? [])
        .map((qualificationId: string) => {
          const q = this.qualifications.find(x => x.id === qualificationId);
          return q ? { id: q.id, description: q.description } : null;
        })
        .filter((x): x is QualificationDTO => x !== null);

    if (qualificationsWithDescription.length === 0) {
      this.errorMessage = 'At least one qualification is required for a Resource.';
      return;
    }

    // 2) Availability + janela de indisponibilidade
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

    // 3) DTO alinhado com o backend
    const body: CreatingResourceDTO = {
      id: `RES-${(v.resourceType ?? 'DefaultType').toUpperCase().replace(/ /g, '_')}-${Date.now()}`,
      name: (v.name ?? '').trim(),
      active: true,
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

      qualifications: qualificationsWithDescription
    };

    this.loading = true;

    this.svc.create(body).subscribe({
      next: () => {
        this.loading = false;
        this.successMessage = 'Resource successfully created!';
        this.errorMessage = null;
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = this.readError(err);
        this.successMessage = null;
      }
    });
  }
}
