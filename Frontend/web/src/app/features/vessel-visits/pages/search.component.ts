import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { VesselVisitService } from '../services/vessel-visit.service';
import { SearchingVesselVisitDto, Status, VesselVisitDto } from '../models/vessel-visit.dto';

@Component({
  selector: 'app-vessel-visit-search',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './search.component.html',
  styleUrls: ['./search.component.scss'],
})
export class VesselVisitSearchComponent {
  private svc = inject(VesselVisitService);

  // --- filtros (inputs) ---
  callerRepId      = signal<string>('');
  vesselImo        = signal<string>('');
  status           = signal<Status | ''>('');
  representativeId = signal<string>('');

  fromEtaLocal = signal<string>('');
  toEtaLocal   = signal<string>('');
  fromEtdLocal = signal<string>('');
  toEtdLocal   = signal<string>('');

  // estados
  loading = signal<boolean>(false);
  error   = signal<string | null>(null);
  results = signal<VesselVisitDto[]>([]);

  // opções de status (para o <select>)
  readonly statuses: Status[] = ['InProgress', 'Submitted', 'Approved', 'Rejected', 'Cancelled'];

  // handlers simples
  onCallerRepIdInput(v: string)      { this.callerRepId.set(v.trim()); }
  onVesselImoInput(v: string)        { this.vesselImo.set(v.trim()); }
  onRepresentativeIdInput(v: string) { this.representativeId.set(v.trim()); }

  onFromEtaInput(v: string)          { this.fromEtaLocal.set(v); }
  onToEtaInput(v: string)            { this.toEtaLocal.set(v); }
  onFromEtdInput(v: string)          { this.fromEtdLocal.set(v); }
  onToEtdInput(v: string)            { this.toEtdLocal.set(v); }

  onStatusChange(v: string) {
    // '' = sem filtro
    this.status.set(v as Status | '');
  }

  // converte string de datetime-local -> ISO UTC (ou null se vazio/inválido)
  private toUtcIso(local: string | null | undefined): string | null {
    if (!local) return null;
    const d = new Date(local);
    if (isNaN(d.getTime())) return null;
    return d.toISOString();
  }

  search(): void {
    const caller = this.callerRepId().trim();
    if (!caller) {
      this.error.set('Caller Representative ID is required.');
      this.results.set([]);
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    this.results.set([]);

    const dto: SearchingVesselVisitDto = {
      callerRepId: caller,
      vesselImo: this.vesselImo() ? this.vesselImo() : null,
      status: this.status() ? (this.status() as Status) : null,
      representativeId: this.representativeId() ? this.representativeId() : null,

      fromEtaUtc: this.toUtcIso(this.fromEtaLocal()),
      toEtaUtc:   this.toUtcIso(this.toEtaLocal()),
      fromEtdUtc: this.toUtcIso(this.fromEtdLocal()),
      toEtdUtc:   this.toUtcIso(this.toEtdLocal()),
    };

    this.svc.search(dto).subscribe({
      next: arr => {
        this.results.set(arr);
        this.loading.set(false);
      },
      error: err => {
        this.loading.set(false);
        this.results.set([]);
        this.error.set(this.readError(err));
      }
    });
  }

  clear(): void {
    this.callerRepId.set('');
    this.vesselImo.set('');
    this.status.set('');
    this.representativeId.set('');

    this.fromEtaLocal.set('');
    this.toEtaLocal.set('');
    this.fromEtdLocal.set('');
    this.toEtdLocal.set('');

    this.error.set(null);
    this.results.set([]);
  }

  private readError(err: any): string {
    if (!err) return 'Unknown error while searching vessel visits.';
    if (err.status === 404) return 'No vessel visits matched your search.';
    if (err.error?.message) return err.error.message;
    return 'Request failed. Check API and proxy settings.';
  }
}
