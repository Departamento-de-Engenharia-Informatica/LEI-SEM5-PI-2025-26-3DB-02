import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { VesselTypeService } from '../services/vessel-type.service';
import { VesselTypeDto } from '../models/vessel-type.dto';

@Component({
  standalone: true,
  selector: 'app-vessel-type-list',
  imports: [CommonModule],
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.scss']
})
export class VesselTypeListComponent {
  private svc = inject(VesselTypeService);

  // --- Card 1: List All ---
  items = signal<VesselTypeDto[]>([]);
  loadingAll = signal<boolean>(false);
  errorAll = signal<string | null>(null);

  // --- Card 2: Get by ID ---
  idInput = signal<string>('');
  resultById = signal<VesselTypeDto | null>(null);
  loadingById = signal<boolean>(false);
  errorById = signal<string | null>(null);

  // --- Card 3: Get by Description ---
  descInput = signal<string>('');
  resultByDesc = signal<VesselTypeDto | null>(null);
  loadingByDesc = signal<boolean>(false);
  errorByDesc = signal<string | null>(null);

  // -------- Actions ----------
  loadAll() {
    this.loadingAll.set(true);
    this.errorAll.set(null);
    this.svc.getAll().subscribe({
      next: data => { this.items.set(data); this.loadingAll.set(false); },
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
      next: q => { this.resultById.set(q); this.loadingById.set(false); },
      error: err => { this.errorById.set(this.readError(err)); this.loadingById.set(false); }
    });
  }

  fetchByDescription() {
    const d = this.descInput().trim();
    if (!d) { this.errorByDesc.set('Please provide a description.'); return; }

    this.loadingByDesc.set(true);
    this.errorByDesc.set(null);
    this.resultByDesc.set(null);

    this.svc.getByDescription(d).subscribe({
      next: q => { this.resultByDesc.set(q); this.loadingByDesc.set(false); },
      error: err => { this.errorByDesc.set(this.readError(err)); this.loadingByDesc.set(false); }
    });
  }

  // -------- Helpers ----------
  private readError(err: any): string {
    if (err?.status === 404) return 'No vessel type found.';
    if (err?.error?.message) return err.error.message;
    return 'Request failed. Check API and proxy settings.';
  }

  onIdInput(v: string) { this.idInput.set(v ?? ''); }
  onDescInput(v: string) { this.descInput.set(v ?? ''); }
}
