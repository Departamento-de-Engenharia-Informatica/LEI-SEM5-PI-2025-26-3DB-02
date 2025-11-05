import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OperationalStaffService } from '../services/operational-staff.service';
import { OperationalStaffDto } from '../models/operational-staff.dto';

@Component({
  standalone: true,
  selector: 'app-operational-staff-list',
  imports: [CommonModule],
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.scss']
})
export class ListComponent {
  private svc = inject(OperationalStaffService);

  // --- Card 1: List All ---
  items = signal<OperationalStaffDto[]>([]);
  loadingAll = signal<boolean>(false);
  errorAll = signal<string | null>(null);

  // --- Card 2: Get by ID ---
  idInput = signal<string>('');
  resultById = signal<OperationalStaffDto | null>(null);
  loadingById = signal<boolean>(false);
  errorById = signal<string | null>(null);

  // --- Card 3: Search / Filter ---
  nameInput = signal<string>('');
  activeOnly = signal<boolean>(false);
  qualIdInput = signal<string>('');
  searchRes = signal<OperationalStaffDto[]>([]);
  loadingSearch = signal<boolean>(false);
  errorSearch = signal<string | null>(null);

  // -------- Actions ----------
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
    if (!id) { this.errorById.set('Please provide an ID.'); return; }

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

    const norm = (s: string | null | undefined) =>
      (s ?? '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');

    const needActive = !!this.activeOnly();
    const hasName   = rawName.length > 0;
    const hasQual   = rawQual.length > 0;

    // 🚫 Se só há nome e tem <2 chars, não pesquisar (nem no servidor)
    if (this.isNameTooShort()) {
      this.searchRes.set([]);
      this.errorSearch.set('Type at least 2 characters for Name.');
      return;
    }

    const opts = {
      name: hasName ? rawName : undefined,
      active: needActive ? true : undefined,
      qualificationId: hasQual ? rawQual : undefined
    };

    this.loadingSearch.set(true);
    this.errorSearch.set(null);
    this.searchRes.set([]);

    this.svc.search(opts).subscribe({
      next: res => {
        const nameQ = norm(rawName);
        const qualQ = norm(rawQual);
        const applyName = hasName && nameQ.length >= 2;   // startsWith

        const filtered = res.filter(s => {
          const first = norm(s.firstName);
          const last  = norm(s.lastName);

          const byName =
            !hasName ? true :
              (applyName && (first.startsWith(nameQ) || last.startsWith(nameQ)));

          const byActive = !needActive || s.active === true;

          const byQual =
            !hasQual ||
            (s.qualifications?.some(q =>
              norm(q.id).includes(qualQ) || norm(q.description).includes(qualQ)
            ) ?? false);

          return byName && byActive && byQual;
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

  // -------- Inputs (sem FormsModule) ----------
  onIdInput(v: string)   { this.idInput.set(v ?? ''); }
  onNameInput(v: string) { this.nameInput.set(v ?? ''); }
  onQualInput(v: string) { this.qualIdInput.set(v ?? ''); }
  onActiveToggle(checked: boolean) { this.activeOnly.set(!!checked); }

  // -------- Helper ----------
  private readError(err: any): string {
    if (err?.status === 404) return 'No record found.';
    if (err?.error?.message) return err.error.message;
    return 'Request failed. Check API and proxy settings.';
  }

  /** Extrai o mecanographicNumber como string, qualquer que seja a forma vinda do backend */
  idOf(x: any): string {
    if (!x) return '';
    const anyId = x.id ?? x.mecanographicNumber ?? x.MecanographicNumber ?? x;
    if (typeof anyId === 'string') return anyId;

    // chaves comuns
    for (const k of ['value','number','mecanographicNumber','id','Number','Value']) {
      const v = anyId?.[k];
      if (typeof v === 'string') return v;
    }

    // tenta encontrar a 1ª string com 8-12 dígitos dentro do objeto
    const cand = Object.values(anyId || {}).find(v => typeof v === 'string') as string | undefined;
    if (cand) return cand;

    return '';
  }

  // helper para saber se o campo Nome está “curto” e é o ÚNICO filtro
  isNameTooShort(): boolean {
    const raw = (this.nameInput() ?? '').trim();
    const hasName = raw.length > 0;
    const otherFilters = this.activeOnly() || (this.qualIdInput()?.trim().length ?? 0) > 0;
    return hasName && raw.length < 2 && !otherFilters;
  }
}

