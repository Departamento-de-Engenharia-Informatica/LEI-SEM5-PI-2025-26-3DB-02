import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ResourceService } from '../services/resource.service';
import { ResourceDTO } from '../models/resource.dto';

@Component({
  standalone: true,
  selector: 'app-resource-list',
  imports: [CommonModule],
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.scss']
})
export class ResourceListComponent {
  private svc = inject(ResourceService);

  // --- Card 1: List All ---
  items = signal<ResourceDTO[]>([]);
  loadingAll = signal<boolean>(false);
  errorAll = signal<string | null>(null);

  // --- Card 2: Get by ID ---
  idInput = signal<string>('');
  resultById = signal<ResourceDTO | null>(null);
  loadingById = signal<boolean>(false);
  errorById = signal<string | null>(null);

  // --- Card 3: Search / Filter ---
  nameInput = signal<string>('');
  activeOnly = signal<boolean>(false);
  qualIdInput = signal<string>('');
  dockInput = signal<string>('');
  setupMinInput = signal<number | null>(null);
  searchRes = signal<ResourceDTO[]>([]);
  loadingSearch = signal<boolean>(false);
  errorSearch = signal<string | null>(null);

  // -------- Actions ----------
  idOf(resource: ResourceDTO): string {
    return resource.id;
  }

  loadAll() {
    this.loadingAll.set(true);
    this.errorAll.set(null);
    this.items.set([]);

    this.svc.list().subscribe({
      next: res => { this.items.set(res); this.loadingAll.set(false); },
      error: err => { this.errorAll.set(this.readError(err)); this.loadingAll.set(false); }
    });
  }

  fetchById() {
    const id = this.idInput().trim();
    if (!id) {
      this.errorById.set('Please provide an ID.');
      return;
    }

    this.loadingById.set(true);
    this.errorById.set(null);
    this.resultById.set(null);

    this.svc.getById(id).subscribe({
      next: res => { this.resultById.set(res); this.loadingById.set(false); },
      error: err => { this.errorById.set(this.readError(err)); this.loadingById.set(false); }
    });
  }

  runSearch() {
    const rawName = (this.nameInput() ?? '').trim();
    const rawQual = (this.qualIdInput() ?? '').trim();
    const dockId = (this.dockInput() ?? '').trim();
    const setupMin = this.setupMinInput();
    const needActive = !!this.activeOnly(); // Se o checkbox de Active Only estiver marcado, será true.

    if (rawName.length === 1) {
      this.searchRes.set([]);
      this.errorSearch.set('Type at least 2 characters for Name, or clear the Name field.');
      return;
    }

    const norm = (s: string | null | undefined) =>
      (s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

    const hasName = rawName.length >= 2;
    const hasQual = rawQual.length > 0;
    const hasDock = dockId.length > 0;
    const hasSetup = setupMin != null;

    const opts = {
      name: hasName ? rawName : undefined,
      active: needActive ? true : undefined, // Aplica o filtro de ativo se necessário.
      qualificationId: hasQual ? rawQual : undefined
    };

    this.loadingSearch.set(true);
    this.errorSearch.set(null);
    this.searchRes.set([]);

    this.svc.search(opts).subscribe({
      next: res => {
        const nameQ = norm(rawName);
        const qualQ = norm(rawQual);
        const dockQ = norm(dockId);

        const filtered = res.filter(s => {
          const first = norm(s.name);
          const last = norm(s.resourceType);

          const byName = !hasName || first.startsWith(nameQ);
          const byActive = !needActive || s.availabilityType === 'ACTIVE'; // Filtra somente os ativos
          const byQual = !hasQual ||
            (s.qualifications?.some(q =>
              norm(q.id).includes(qualQ) || norm(q.description).includes(qualQ)
            ) ?? false);
          const byDock = !hasDock || (s.dockId && norm(s.dockId).includes(dockQ));
          const bySetup = !hasSetup || (s.setupTime != null && s.setupTime >= setupMin!);

          return byName && byActive && byQual && byDock && bySetup; // Aplica todos os filtros, incluindo o de ativo
        });

        this.searchRes.set(filtered);
        this.loadingSearch.set(false);
      },
      error: err => {
        this.errorSearch.set(this.readError(err));
        this.loadingSearch.set(false);
      }
    });
  }



  // -------- Inputs ----------
  onIdInput(v: string) { this.idInput.set(v ?? ''); }
  onNameInput(v: string) { this.nameInput.set(v ?? ''); }
  onQualInput(v: string) { this.qualIdInput.set(v ?? ''); }
  onDockInput(v: string) { this.dockInput.set(v ?? ''); } // NOVO
  onSetupMinInput(v: number | null) { this.setupMinInput.set(v); } // NOVO
  onActiveToggle(checked: boolean) { this.activeOnly.set(!!checked); }

  // -------- Helper ----------
  private readError(err: any): string {
    if (err?.status === 404) return 'No record found.';
    if (err?.error?.message) return err.error.message;
    return 'Request failed. Check API and proxy settings.';
  }

  disableSearch(): boolean {
    const n = (this.nameInput() ?? '').trim();
    return n.length === 1;
  }

  isNameOneChar(): boolean {
    const n = (this.nameInput() ?? '').trim();
    return n.length === 1;
  }
}
