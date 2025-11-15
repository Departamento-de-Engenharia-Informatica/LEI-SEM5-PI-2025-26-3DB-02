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

  // Listas usadas nos <select>
  resourceTypes = ['Container Crane', 'Forklift', 'Truck', 'RTG'];

  docks = [
    { id: 'D1', name: 'Dock 1' },
    { id: 'D2', name: 'Dock 2' },
    { id: 'D3', name: 'Dock 3' }
  ];

  windowKinds = ['Maintenance', 'ContractLimit', 'Leave', 'Training', 'Other'];

  // Estado
  resources: ResourceDTO[] = [];
  resourceId: string | null = null;
  resourceSelected: ResourceDTO | null = null;
  isFormModified = false;          // já não é crítico, mas deixo
  private originalValue: any = null;

  successMessage: string | null = null;
  errorMessage: string | null = null;

  form = this.fb.group({
    id: ['', [Validators.required]],
    name: ['', [Validators.required, Validators.minLength(2)]],
    resourceType: ['', [Validators.required]],
    availabilityType: ['ACTIVE', [Validators.required]],
    qualifications: this.fb.array([]),
    setupTime: [0],
    // NOTA: estes campos estão planos, tal como no create
    containersPerHour: [0],
    containersPerTrip: [0],
    avgSpeedKmPerHour: [0],
    dockId: [''],
    windowKind: ['', [Validators.required]],
  });

  async ngOnInit() {
    this.svc.list().subscribe((resources: ResourceDTO[]) => {
      this.resources = resources;
    });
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

      // Corrigir tipo do kind vindo da API
      const windowKind = resource.unavailabilityWindow?.[0]?.kind;
      let kindToUse = 'Maintenance';
      if (typeof windowKind === 'string' && this.windowKinds.includes(windowKind)) {
        kindToUse = windowKind;
      }

      // Preencher o formulário com o recurso escolhido
      this.form.patchValue({
        id: resource.id ?? '',
        name: resource.name ?? '',
        resourceType: resource.resourceType ?? '',
        availabilityType: resource.availabilityType ?? 'ACTIVE',
        qualifications: resource.qualifications?.map(q => q.id) ?? [],
        setupTime: resource.setupTime ?? null,
        containersPerHour: resource.capacity?.containersPerHour ?? null,
        containersPerTrip: resource.capacity?.containersPerTrip ?? null,
        avgSpeedKmPerHour: resource.capacity?.avgSpeedKmPerHour ?? null,
        dockId: resource.dockId ?? null,
        windowKind: kindToUse,
      });

      // snapshot do estado original para comparação no submit
      this.originalValue = this.form.getRawValue();
      this.isFormModified = false;
    });
  }

  async submit() {
    this.successMessage = null;
    this.errorMessage = null;

    if (this.form.invalid) return;

    if (!this.resourceId) {
      this.errorMessage = 'Select a resource first.';
      alert(this.errorMessage);
      return;
    }

    // Verificar se houve alterações comparando estado atual com o original
    const current = this.form.getRawValue();
    const originalJson = JSON.stringify(this.originalValue ?? {});
    const currentJson = JSON.stringify(current);

    if (originalJson === currentJson) {
      this.errorMessage = 'No changes detected.';
      alert(this.errorMessage);
      return;
    }

    const updatedResource = current as unknown as ResourceDTO;

    try {
      await firstValueFrom(this.svc.edit(this.resourceId, updatedResource));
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

  // podes apagar isto se quiseres, já não é necessário para a lógica
  onInputChange() {
    this.isFormModified = true;
  }
}
