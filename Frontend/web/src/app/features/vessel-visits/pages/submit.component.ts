import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { VesselVisitService } from '../services/vessel-visit.service';
import { Status, VesselVisitDto } from '../models/vessel-visit.dto';

@Component({
  selector: 'app-vessel-visit-submit',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './submit.component.html',
  styleUrls: ['./submit.component.scss'],
})
export class VesselVisitSubmitComponent {
  private svc = inject(VesselVisitService);
  private router = inject(Router);

  // lista de visitas InProgress
  visitsInProgress = signal<VesselVisitDto[]>([]);
  selectedVisitId = signal<string>('');

  // visita selecionada (detalhes)
  visit = signal<VesselVisitDto | null>(null);

  loadingList = signal<boolean>(true);
  loadingSubmit = signal<boolean>(false);
  error = signal<string | null>(null);
  success = signal<string | null>(null);

  ngOnInit(): void {
    this.loadInProgressVisits();
  }

  private loadInProgressVisits(): void {
    this.loadingList.set(true);
    this.error.set(null);
    this.success.set(null);

    this.svc.getAll().subscribe({
      next: vs => {
        const onlyInProgress = vs.filter(v => v.status === 'InProgress');
        this.visitsInProgress.set(onlyInProgress);

        // se a selectedId já não existir, limpa seleção
        if (!onlyInProgress.some(v => v.id === this.selectedVisitId())) {
          this.selectedVisitId.set('');
          this.visit.set(null);
        }

        this.loadingList.set(false);
      },
      error: () => {
        this.error.set('Failed to load vessel visits.');
        this.loadingList.set(false);
      }
    });
  }

  onSelectVisit(id: string): void {
    this.selectedVisitId.set(id);
    this.success.set(null);
    this.error.set(null);

    if (!id) {
      this.visit.set(null);
      return;
    }

    // podes simplesmente usar o objeto da lista, mas usar getById garante frescura
    this.svc.getById(id).subscribe({
      next: v => this.visit.set(v),
      error: () => {
        this.error.set('Failed to load selected vessel visit.');
        this.visit.set(null);
      }
    });
  }

  submit(): void {
    const id = this.selectedVisitId();
    if (!id) {
      this.error.set('You must select a vessel visit to submit.');
      return;
    }

    const current = this.visit();
    if (!current || current.status !== 'InProgress') {
      this.error.set('Only visits with status InProgress can be submitted.');
      return;
    }

    this.loadingSubmit.set(true);
    this.error.set(null);
    this.success.set(null);

    this.svc.submit(id).subscribe({
      next: updated => {
        this.visit.set(updated);
        this.success.set('Vessel visit successfully submitted.');

        // se já não for InProgress, removê-la da lista de seleção
        if (updated.status !== 'InProgress') {
          this.visitsInProgress.update(list =>
            list.filter(v => v.id !== updated.id)
          );
          this.selectedVisitId.set('');
        }

        this.loadingSubmit.set(false);
      },
      error: err => {
        this.error.set(err?.error?.message ?? 'Submit failed.');
        this.loadingSubmit.set(false);
      }
    });
  }

  back(): void {
    this.router.navigate(['/app/vessel-visits']);
  }

  // helper para mostrar label bonitinha no select
  displayVisitOption(v: VesselVisitDto): string {
    return `${v.id} — IMO ${v.vesselId} — ETA ${new Date(v.eta).toLocaleString()}`;
  }
}

