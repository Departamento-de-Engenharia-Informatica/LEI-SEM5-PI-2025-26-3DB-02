import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ResourceService } from '../services/resource.service';
import { ResourceDTO } from '../models/resource.dto';

// Modelo usado na UI (ResourceDTO + campos crus extra)
type UiResource = ResourceDTO & {
  setupDescription?: string | null;
  unavailStartUtc?: string | null;
  unavailEndUtc?: string | null;
  unavailReason?: string | null;
  availability?: string | null;
};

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
  items = signal<UiResource[]>([]);
  loadingAll = signal<boolean>(false);
  errorAll = signal<string | null>(null);

  // --- Card 2: Get by ID ---
  idInput = signal<string>('');
  resultById = signal<UiResource | null>(null);
  loadingById = signal<boolean>(false);
  errorById = signal<string | null>(null);

  // --- Card 3: Search / Filter ---
  nameInput = signal<string>('');
  activeOnly = signal<boolean>(false);
  qualIdInput = signal<string>('');
  setupMinInput = signal<number | null>(null);
  searchRes = signal<UiResource[]>([]);
  loadingSearch = signal<boolean>(false);
  errorSearch = signal<string | null>(null);

  // -------- NORMALIZAÇÃO DA RESPOSTA ----------

  private normalize(raw: any): UiResource {
    // 1) Setup time (minutos) – usa setupTime ou setupMinutes
    const setupTime = raw.setupTime ?? raw.setupMinutes ?? null;

    // 2) Capacity – se não vier capacity, monta a partir dos campos planos
    const capacity = raw.capacity ?? {
      containersPerHour: raw.containersPerHour ?? null,
      containersPerTrip: raw.containersPerTrip ?? null,
      avgSpeedKmPerHour: raw.avgSpeedKmPerHour ?? null
    };

    // 3) Unavailability:
    //    - se o service já construiu raw.unavailabilityWindow, usamos isso
    //    - senão, tentamos construir a partir dos campos unavail*
    const hasWindowFromService =
      Array.isArray(raw.unavailabilityWindow) && raw.unavailabilityWindow.length > 0;

    const hasWindowFields =
      !!(raw.unavailStartUtc || raw.unavailEndUtc || raw.unavailReason);

    const unavailabilityWindow = hasWindowFromService
      ? raw.unavailabilityWindow
      : (hasWindowFields
        ? [{
          start: raw.unavailStartUtc ?? null,
          end: raw.unavailEndUtc ?? null,
          reason: raw.unavailReason ?? '',
          kind: raw.availability ?? raw.availabilityType ?? 'Other'
        }]
        : null);

    const ui: UiResource = {
      // campos do ResourceDTO "normal"
      id: raw.id,
      name: raw.name,
      active: !!raw.active,
      resourceType: raw.resourceType,
      availabilityType: raw.availabilityType,
      setupTime,
      capacity,
      unavailabilityWindow,
      qualifications: raw.qualifications ?? null,
      dockId: raw.dockId ?? null,

      // extras que só a list/edit usam diretamente
      setupDescription: raw.setupDescription ?? null,
      unavailStartUtc: raw.unavailStartUtc ?? null,
      unavailEndUtc: raw.unavailEndUtc ?? null,
      unavailReason: raw.unavailReason ?? null,
      availability: raw.availability ?? null
    };

    return ui;
  }

  private normalizeMany(list: any[]): UiResource[] {
    return (list ?? []).map(x => this.normalize(x));
  }

  // -------- Actions ----------

  idOf(resource: UiResource): string {
    return resource.id;
  }

  loadAll() {
    this.loadingAll.set(true);
    this.errorAll.set(null);
    this.items.set([]);

    this.svc.list().subscribe({
      next: res => {
        this.items.set(this.normalizeMany(res as any[]));
        this.loadingAll.set(false);
      },
      error: err => {
        this.errorAll.set(this.readError(err));
        this.loadingAll.set(false);
      }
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
      next: res => {
        this.resultById.set(this.normalize(res as any));
        this.loadingById.set(false);
      },
      error: err => {
        this.errorById.set(this.readError(err));
        this.loadingById.set(false);
      }
    });
  }

  runSearch() {
    const rawName = (this.nameInput() ?? '').trim();
    const rawQual = (this.qualIdInput() ?? '').trim();
    const setupMin = this.setupMinInput();
    const needActive = !!this.activeOnly();

    if (rawName.length === 1) {
      this.searchRes.set([]);
      this.errorSearch.set('Type at least 2 characters for Name, or clear the Name field.');
      return;
    }

    const norm = (s: string | null | undefined) =>
      (s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

    const hasName = rawName.length >= 2;
    const hasQual = rawQual.length > 0;
    const hasSetup = setupMin != null;

    const opts = {
      name: hasName ? rawName : undefined,
      active: needActive ? true : undefined,
      qualificationId: hasQual ? rawQual : undefined
    };

    this.loadingSearch.set(true);
    this.errorSearch.set(null);
    this.searchRes.set([]);

    this.svc.search(opts).subscribe({
      next: resRaw => {
        const res = this.normalizeMany(resRaw as any[]);

        const nameQ = norm(rawName);
        const qualQ = norm(rawQual);

        const filtered = res.filter(s => {
          const byName = !hasName || norm(s.name).startsWith(nameQ);
          const byActive = !needActive || s.availabilityType === 'ACTIVE';
          const byQual = !hasQual ||
            (s.qualifications?.some(q =>
              norm(q.id).includes(qualQ) || norm(q.description).includes(qualQ)
            ) ?? false);
          const bySetup = !hasSetup || (s.setupTime != null && s.setupTime >= setupMin!);

          return byName && byActive && byQual && bySetup;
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
  onSetupMinInput(v: number | null) { this.setupMinInput.set(v); }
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
