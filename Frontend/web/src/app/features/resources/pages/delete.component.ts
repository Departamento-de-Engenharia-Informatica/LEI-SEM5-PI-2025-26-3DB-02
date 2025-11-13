import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ResourceService } from '../services/resource.service';
import { ResourceDTO } from '../models/resource.dto';

@Component({
  selector: 'app-resource-delete',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './delete.component.html',
  styleUrls: ['./delete.component.scss']
})
export class ResourceDeleteComponent {
  private fb = inject(FormBuilder);
  private svc = inject(ResourceService);
  private router = inject(Router);

  resources: ResourceDTO[] = []; // Lista de recursos para o select
  successMessage: string | null = null;
  errorMessage: string | null = null;

  form = this.fb.group({
    id: ['', [Validators.required, Validators.minLength(1)]],
  });

  constructor() {
    this.loadResources(); // Carregar os recursos ao inicializar o componente
  }

  // Método para carregar todos os recursos
  loadResources(): void {
    this.svc.list().subscribe({
      next: (resources) => {
        this.resources = resources; // Preencher a lista de recursos
      },
      error: (err) => {
        this.errorMessage = 'Error loading resources';
      }
    });
  }

  submit(): void {
    if (this.form.invalid) return;

    const id: string = this.form.value.id!;
    const ok = window.confirm(`Are you sure you want to delete resource "${id}"?`);
    if (!ok) return;

    this.svc.delete(id).subscribe({
      next: () => {
        this.successMessage = `Resource "${id}" deleted successfully.`;
        this.errorMessage = null;
        alert(this.successMessage);
        this.router.navigate(['/app/resources']);
      },
      error: (err) => {
        this.errorMessage = err?.message || 'Error deleting resource';
        this.successMessage = null;
        alert(this.errorMessage);
      },
    });
  }

  cancel() {
    this.router.navigate(['/app/resources']);
  }
}
