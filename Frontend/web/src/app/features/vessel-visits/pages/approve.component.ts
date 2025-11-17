import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { VesselVisitService } from '../services/vessel-visit.service';
import { DockService } from '../../docks/services/dock.service';
import { DockDto } from '../../docks/models/dock.dto';
import { VesselVisitDto } from '../models/vessel-visit.dto';
import { AuthService } from '@auth0/auth0-angular';   // <--- NOVO

@Component({
  selector: 'app-vessel-visit-approve',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './approve.component.html',
  styleUrls: ['./approve.component.scss'],
})
export class VesselVisitApproveComponent {
  private svc = inject(VesselVisitService);
  private dockSvc = inject(DockService);
  private router = inject(Router);
  private auth = inject(AuthService);               // <--- NOVO

  // visitas com status Submitted
  visitsSubmitted = signal<VesselVisitDto[]>([]);
  selectedVisitId = signal<string>('');
  visit = signal<VesselVisitDto | null>(null);

  // docks disponíveis
  docks = signal<DockDto[]>([]);
  selectedDockId = signal<string>('');

  // Officer atual (user autenticado)
  officerId = signal<string>('');                   // <--- NOVO

  loadingVisits = signal<boolean>(true);
  loadingDocks = signal<boolean>(true);
  loadingApprove = signal<boolean>(false);

  error = signal<string | null>(null);
  success = signal<string | null>(null);

  ngOnInit(): void {
    this.loadSubmittedVisits();
    this.loadDocks();
    this.loadOfficerId();                           // <--- NOVO
  }

  // -------------------------------------------------
  // OfficerId a partir do utilizador autenticado (Auth0)
  // -------------------------------------------------
  private loadOfficerId(): void {
    this.auth.user$.subscribe({
      next: user => {
        // podes adaptar: usar name, nickname, etc.
        const officer =
          (user?.email ?? user?.name ?? '').toString().trim();
        this.officerId.set(officer);
      },
      error: () => {
        // se falhar, deixamos vazio e tratamos no approve()
        this.officerId.set('');
      }
    });
  }

  // -------------------------------------------------
  // Carregamentos iniciais
  // -------------------------------------------------
  private loadSubmittedVisits(): void {
    this.loadingVisits.set(true);
    this.error.set(null);
    this.success.set(null);

    this.svc.getAll().subscribe({
      next: vs => {
        const onlySubmitted = vs.filter(v => v.status === 'Submitted');
        this.visitsSubmitted.set(onlySubmitted);

        if (!onlySubmitted.some(v => v.id === this.selectedVisitId())) {
          this.selectedVisitId.set('');
          this.visit.set(null);
        }

        this.loadingVisits.set(false);
      },
      error: () => {
        this.error.set('Failed to load vessel visits.');
        this.loadingVisits.set(false);
      },
    });
  }

  private loadDocks(): void {
    this.loadingDocks.set(true);

    this.dockSvc.listAll().subscribe({
      next: ds => {
        this.docks.set(ds ?? []);
        this.loadingDocks.set(false);
      },
      error: () => {
        this.error.set('Failed to load docks.');
        this.loadingDocks.set(false);
      },
    });
  }

  // -------------------------------------------------
  // Handlers de seleção
  // -------------------------------------------------
  onSelectVisit(id: string): void {
    this.selectedVisitId.set(id);
    this.success.set(null);
    this.error.set(null);

    if (!id) {
      this.visit.set(null);
      return;
    }

    this.svc.getById(id).subscribe({
      next: v => this.visit.set(v),
      error: () => {
        this.error.set('Failed to load selected vessel visit.');
        this.visit.set(null);
      },
    });
  }

  onSelectDock(dockId: string): void {
    this.selectedDockId.set(dockId);
  }

  // Label bonitinha para o select de visits
  displayVisitOption(v: VesselVisitDto): string {
    return `${v.id} — IMO ${v.vesselId} — ETA ${new Date(v.eta).toLocaleString()}`;
  }

  // Label bonitinha para o select de docks
  dockNameFor(id: string): string {
    const d = this.docks().find(x => x.id === id);
    if (!d) return id;
    return `${d.id} — ${d.name.firstName} ${d.name.lastName} — ${d.location.terminalName} / ${d.location.berthCode}`;
  }

  // -------------------------------------------------
  // Approve
  // -------------------------------------------------
  approve(): void {
    const id = this.selectedVisitId();
    const dockId = this.selectedDockId();
    const officerId = this.officerId().trim();      // <--- NOVO

    if (!id) {
      this.error.set('You must select a vessel visit to approve.');
      return;
    }

    const current = this.visit();
    if (!current || current.status !== 'Submitted') {
      this.error.set('Only visits with status Submitted can be approved.');
      return;
    }

    if (!dockId) {
      this.error.set('You must select a dock to assign.');
      return;
    }

    if (!officerId) {                               // <--- NOVO
      this.error.set('Could not determine the current officer. Please login again.');
      return;
    }

    this.loadingApprove.set(true);
    this.error.set(null);
    this.success.set(null);

    this.svc.approve(id, dockId, officerId).subscribe({  // <--- officerId enviado
      next: updated => {
        this.visit.set(updated);
        this.success.set('Vessel visit successfully approved.');

        if (updated.status !== 'Submitted') {
          this.visitsSubmitted.update(list =>
            list.filter(v => v.id !== updated.id),
          );
          this.selectedVisitId.set('');
          this.selectedDockId.set('');
        }

        this.loadingApprove.set(false);
      },
      error: err => {
        this.error.set(
          err?.error?.message ?? 'Failed to approve vessel visit.',
        );
        this.loadingApprove.set(false);
      },
    });
  }

  back(): void {
    this.router.navigate(['/app/vessel-visits']);
  }
}

