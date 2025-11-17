import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { VesselVisitService } from '../services/vessel-visit.service';
import { Status, VesselVisitDto } from '../models/vessel-visit.dto';

@Component({
  selector: 'app-vessel-visit-cancel',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './cancel.component.html',
  styleUrls: ['./cancel.component.scss'],
})
export class VesselVisitCancelComponent {
  private svc = inject(VesselVisitService);
  private router = inject(Router);

  // Visits que podem ser canceladas (InProgress ou Submitted)
  visitsCancelable = signal<VesselVisitDto[]>([]);
  selectedVisitId = signal<string>('');
  visit = signal<VesselVisitDto | null>(null);

  // motivo opcional
  reason = signal<string>('');

  loadingVisits = signal<boolean>(true);
  loadingCancel = signal<boolean>(false);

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
        // ❗ só InProgress ou Submitted são canceláveis
        const onlyCancelable = vs.filter(
          v => v.status === 'InProgress' || v.status === 'Submitted'
        );
        this.visitsCancelable.set(onlyCancelable);

        if (!onlyCancelable.some(v => v.id === this.selectedVisitId())) {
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

  cancelVisit(): void {
    const id = this.selectedVisitId();
    const reason = this.reason().trim() || null;

    if (!id) {
      this.error.set('You must select a vessel visit.');
      return;
    }

    // segurança extra: garantir que está InProgress/Submitted
    const current = this.visit();
    if (!current || (current.status !== 'InProgress' && current.status !== 'Submitted')) {
      this.error.set('Only InProgress or Submitted visits can be cancelled.');
      return;
    }

    this.loadingCancel.set(true);
    this.error.set(null);
    this.success.set(null);

    this.svc.cancel(id, reason).subscribe({
      next: updated => {
        this.success.set('Vessel visit successfully cancelled.');

        this.visitsCancelable.update(list =>
          list.filter(v => v.id !== updated.id)
        );

        this.selectedVisitId.set('');
        this.visit.set(null);
        this.reason.set('');
        this.loadingCancel.set(false);
      },
      error: err => {
        this.error.set(err?.error?.message ?? 'Cancel failed.');
        this.loadingCancel.set(false);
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
    return 'status-pill';
  }
}
