import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { QualificationService } from '../services/qualification.service';
import { QualificationDto } from '../models/qualification.dto';

@Component({
  standalone: true,
  selector: 'app-qualification-list',
  imports: [CommonModule],
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.scss']
})
export class ListComponent {
  private svc = inject(QualificationService);

  // --- Card 1: List All ---
  items = signal<QualificationDto[]>([]);
  loadingAll = signal<boolean>(false);
  errorAll = signal<string | null>(null);

  // --- Card 2: Get by ID ---
  idInput = signal<string>('');
  resultById = signal<QualificationDto | null>(null);
  loadingById = signal<boolean>(false);
  errorById = signal<string | null>(null);

  // --- Card 3: Get by Description ---
  descInput = signal<string>('');
  resultByDesc = signal<QualificationDto | null>(null);
  loadingByDesc = signal<boolean>(false);
  errorByDesc = signal<string | null>(null);


  // ---------- Actions ----------
  loadAll() {
    this.loadingAll.set(true);
    this.errorAll.set(null);
    this.svc.listAll().subscribe({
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

  // ---------- Helpers ----------
  private readError(err: any): string {
    if (err?.status === 404) return 'No qualification found.';
    if (err?.error?.message) return err.error.message;
    return 'Request failed. Check API and proxy settings.';
  }

  // binds de input (sem FormsModule)
  onIdInput(v: string)   { this.idInput.set(v ?? ''); }
  onDescInput(v: string) { this.descInput.set(v ?? ''); }
}
