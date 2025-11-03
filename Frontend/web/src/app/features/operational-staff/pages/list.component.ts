import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OperationalStaffService } from '../services/operational-staff.service';
import { OperationalStaffDto } from '../models/operational-staff.dto';

@Component({
  standalone: true,
  selector: 'app-operational-staff-list',
  imports: [CommonModule],
  template: `
    <section class="staff-list">
      <h2>Operational Staff</h2>

      <div class="toolbar">
        <input
          placeholder="Search by name/email..."
          (input)="search($any($event.target).value)"
        />
        <select (change)="filterStatus($any($event.target).value)">
          <option value="">All</option>
          <option value="available">Available</option>
          <option value="unavailable">Unavailable</option>
        </select>
      </div>

      <ul>
        <li *ngFor="let s of staff()">
          <b>{{ s.shortName }}</b>
          <small> — {{ s.mecanographicNumber }}</small><br />
          {{ s.email }} · {{ s.phone || '—' }} · <i>{{ s.status }}</i>

          <div *ngIf="s.qualifications?.length">
            <small>Qualifications: {{ formatQualifications(s) }}</small>
          </div>
        </li>
      </ul>
    </section>
  `,
  styles: [`
    .toolbar { display:flex; gap:.5rem; margin:.5rem 0; }
    input, select { padding:.4rem .6rem; }
    ul { list-style: none; padding: 0; }
    li { margin: .5rem 0; padding:.5rem 0; border-bottom: 1px solid #eee; }
  `]
})
export class ListComponent {
  private svc = inject(OperationalStaffService);
  staff = signal<OperationalStaffDto[]>([]);

  query = '';
  status: '' | 'available' | 'unavailable' = '';

  constructor() {
    this.load();
  }

  load() {
    const params = {
      q: this.query || undefined,
      status: this.status || undefined,
    };
    this.svc.list(params).subscribe(res => this.staff.set(res));
  }

  search(q: string) {
    this.query = q;
    this.load();
  }

  filterStatus(value: string) {
    this.status = (value as any) || '';
    this.load();
  }

  formatQualifications(staff: OperationalStaffDto): string {
    return staff.qualifications?.map(q => q.name).join(', ') ?? '—';
  }
}

