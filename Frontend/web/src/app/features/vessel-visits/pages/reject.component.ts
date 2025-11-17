import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { VesselVisitService } from '../services/vessel-visit.service';
import { VesselVisitDto } from '../models/vessel-visit.dto';
import { AuthService } from '@auth0/auth0-angular';

@Component({
  selector: 'app-vessel-visit-reject',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './reject.component.html',
  styleUrls: ['./reject.component.scss'],
})
export class VesselVisitRejectComponent {
  private svc = inject(VesselVisitService);
  private auth = inject(AuthService);
  private router = inject(Router);

  // lista de visits com status Submitted
  visitsSubmitted = signal<VesselVisitDto[]>([]);
  selectedVisitId = signal<string>('');
  visit = signal<VesselVisitDto | null>(null);

  // texto da justificação
  justification = signal<string>('');

  // loading flags
  loadingVisits = signal<boolean>(true);
  loadingReject = signal<boolean>(false);

  // mensagens de estado
  error = signal<string | null>(null);
  success = signal<string | null>(null);

  // Officer atual (user autenticado)
  officerId = signal<string>('');

  ngOnInit(): void {
    this.loadVisits();
    this.loadOfficerId();
  }

  // -------------------------------------------------
  // OfficerId a partir do utilizador autenticado (Auth0)
  // -------------------------------------------------
  private loadOfficerId(): void {
    this.auth.user$.subscribe({
      next: user => {
        // podemos usar email ou name como identificador
        const officer = (user?.email ?? user?.name ?? '').toString().trim();
        this.officerId.set(officer);
      },
      error: () => {
        // se falhar, mantemos vazio e tratamos na validação do reject()
        this.officerId.set('');
      }
    });
  }

  // -------------------------------------------------
  // Carregar apenas visits Submitted
  // -------------------------------------------------
  private loadVisits(): void {
    this.loadingVisits.set(true);
    this.error.set(null);
    this.success.set(null);

    this.svc.getAll().subscribe({
      next: vs => {
        const onlySubmitted = vs.filter(v => v.status === 'Submitted');
        this.visitsSubmitted.set(onlySubmitted);

        // garantir que selectedId continua válido
        if (!onlySubmitted.some(v => v.id === this.selectedVisitId())) {
          this.selectedVisitId.set('');
          this.visit.set(null);
        }

        this.loadingVisits.set(false);
      },
      error: () => {
        this.error.set('Failed to load vessel visits.');
        this.loadingVisits.set(false);
      }
    });
  }

  // -------------------------------------------------
  // Selecionar uma visit
  // -------------------------------------------------
  onSelectVisit(id: string): void {
    this.selectedVisitId.set(id);
    this.error.set(null);
    this.success.set(null);

    if (!id) {
      this.visit.set(null);
      return;
    }

    this.svc.getById(id).subscribe({
      next: v => this.visit.set(v),
      error: () => {
        this.error.set('Failed to load selected vessel visit.');
        this.visit.set(null);
      }
    });
  }

  // -------------------------------------------------
  // Enviar rejeição
  // -------------------------------------------------
  reject(): void {
    const id = this.selectedVisitId();
    const justification = this.justification().trim();
    const officer = this.officerId().trim();

    if (!id) {
      this.error.set('You must select a vessel visit.');
      return;
    }

    if (!justification) {
      this.error.set('Justification is required.');
      return;
    }

    if (!officer) {
      this.error.set('Authenticated officer ID not found.');
      return;
    }

    this.loadingReject.set(true);
    this.error.set(null);
    this.success.set(null);

    // Envia a justificação normal e o officerId vai na query string (service)
    this.svc.reject(id, justification, officer).subscribe({
      next: updated => {
        this.success.set('Vessel visit successfully rejected.');

        // Remove a visit da lista (já não está Submitted)
        this.visitsSubmitted.update(list =>
          list.filter(v => v.id !== updated.id)
        );

        this.selectedVisitId.set('');
        this.visit.set(null);
        this.justification.set('');
        this.loadingReject.set(false);
      },
      error: err => {
        this.error.set(err?.error?.message ?? 'Reject failed.');
        this.loadingReject.set(false);
      }
    });
  }

  back(): void {
    this.router.navigate(['/app/vessel-visits']);
  }

  // label bonita para o select (igual ao approve/submit)
  displayVisitOption(v: VesselVisitDto): string {
    return `${v.id} — IMO ${v.vesselId} — ETA ${new Date(v.eta).toLocaleString()}`;
  }
}

