import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { VesselVisitService } from '../services/vessel-visit.service';
import { Status, VesselVisitDto } from '../models/vessel-visit.dto';

@Component({
  selector: 'app-vessel-visit-delete',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './delete.component.html',
  styleUrls: ['./delete.component.scss'],
})
export class VesselVisitDeleteComponent {
  private svc = inject(VesselVisitService);
  private router = inject(Router);

  // Agora: *todas* as visitas podem ser apagadas (sem filtro por status)
  visitsDeletable = signal<VesselVisitDto[]>([]);
  selectedVisitId = signal<string>('');
  visit = signal<VesselVisitDto | null>(null);

  loadingVisits = signal<boolean>(true);
  loadingDelete = signal<boolean>(false);

  error = signal<string | null>(null);
  success = signal<string | null>(null);

  ngOnInit(): void {
    this.loadVisits();
  }

  private loadVisits(): void {
    this.loadingVisits.set(true);
    this.error.set(null);
    this.success.set(null);

    this.svc.getAll().subscribe({
      next: vs => {
        // Já não filtramos pelo status: todas as visits são candidatáveis a delete
        this.visitsDeletable.set(vs);

        if (!vs.some(v => v.id === this.selectedVisitId())) {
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

  deleteVisit(): void {
    const id = this.selectedVisitId();
    const current = this.visit();

    if (!id) {
      this.error.set('You must select a vessel visit.');
      return;
    }

    if (!current) {
      this.error.set('Selected vessel visit data is not loaded.');
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to permanently delete vessel visit "${id}"?`
    );
    if (!confirmed) return;

    this.loadingDelete.set(true);
    this.error.set(null);
    this.success.set(null);

    this.svc.delete(id).subscribe({
      next: () => {
        this.success.set('Vessel visit successfully deleted.');

        this.visitsDeletable.update(list => list.filter(v => v.id !== id));

        this.selectedVisitId.set('');
        this.visit.set(null);
        this.loadingDelete.set(false);
      },
      error: err => {
        this.error.set(err?.error?.message ?? 'Delete failed.');
        this.loadingDelete.set(false);
      }
    });
  }

  back(): void {
    this.router.navigate(['/app/vessel-visits']);
  }

  displayVisitOption(v: VesselVisitDto): string {
    return `${v.id} — IMO ${v.vesselId} — ETA ${new Date(v.eta).toLocaleString()}`;
  }

  statusClass(status: Status): string {
    if (status === 'InProgress') return 'status-pill status-pill--inprogress';
    if (status === 'Submitted') return 'status-pill status-pill--submitted';
    if (status === 'Approved') return 'status-pill status-pill--approved';
    if (status === 'Rejected') return 'status-pill status-pill--rejected';
    if (status === 'Cancelled') return 'status-pill status-pill--cancelled';
    return 'status-pill';
  }
}
