import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ResourceService } from '../services/resource.service';
import { CreatingResourceDTO } from '../models/resource.dto';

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

  form = this.fb.group({
    name: ['', [Validators.required, Validators.pattern(/^(\S+)\s+(\S+).*/)]],  // Validar dois ou mais nomes separados por espaço
    resourceType: ['', [Validators.required]],
    availabilityType: ['ACTIVE', [Validators.required]],
    setupTime: [null, [Validators.min(0)]],
    containersPerHour: [null, [Validators.min(0)]],
    containersPerTrip: [null, [Validators.min(0)]],
    avgSpeedKmPerHour: [null, [Validators.min(0)]],
    dockId: ['', [Validators.required]],
    qualifications: this.fb.control<string[]>([]),
    unavailabilityWindow: [''],
    windowStart: [''],
    windowEnd: [''],
    windowReason: [''],
    windowKind: ['Maintenance'],
  });

  loading = false;
  errorMessage: string | null = null;
  successMessage: string | null = null;

  submit() {
    if (this.form.invalid) return;

    // Garantir que as qualificações sejam enviadas corretamente
    const qualificationsWithDescription = (this.form.value.qualifications ?? []).map((qualificationId: string) => {
      const qualification = this.qualifications.find(q => q.id === qualificationId);
      return qualification ? { id: qualification.id, description: qualification.description } : null;
    }).filter(Boolean); // Remove valores null caso não haja correspondência

    // Verificar se as qualificações estão corretas
    if (qualificationsWithDescription.length === 0) {
      this.errorMessage = 'At least one qualification is required for a Resource.';
      return;
    }

    const body = {
      ...this.form.value,
      qualifications: qualificationsWithDescription,
      id: `RES-${(this.form.value.resourceType ?? 'DefaultType').toUpperCase().replace(/ /g, '_')}-${new Date().getTime()}`, // Garantir que resourceType não seja nulo
    } as CreatingResourceDTO;

    this.svc.create(body).subscribe({
      next: () => {
        this.successMessage = 'Resource successfully created!';
        this.errorMessage = null;

        // Reset do formulário, mas sem redirecionar
        this.form.reset();

        // Preencher valores padrão após a criação do recurso
        this.form.patchValue({
          resourceType: 'Container Crane',  // Exemplo de valor padrão
          availabilityType: 'ACTIVE',      // Exemplo de valor padrão
          qualifications: [],              // Limpar ou adicionar outras qualificações padrão
          // Outros campos podem ser preenchidos com valores padrão conforme necessário
        });
      },
      error: (err) => {
        this.errorMessage = this.readError(err);
        this.successMessage = null;
      }
    });
  }

  resetForm() {
    this.form.reset();
    this.successMessage = null;
    this.errorMessage = null;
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

  private readError(err: any): string {
    return err?.message || 'Error creating resource';
  }
}
