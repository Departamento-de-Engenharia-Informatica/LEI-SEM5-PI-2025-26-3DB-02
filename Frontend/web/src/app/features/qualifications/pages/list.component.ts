import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { QualificationService } from '../services/qualification.service';
import { QualificationDto } from '../models/qualification.dto';

@Component({
  standalone: true,
  selector: 'app-qualification-list',
  imports: [CommonModule],
  template: `
    <section class="qualification-list">
      <h2>Qualifications</h2>

      <div class="toolbar">
        <input
          placeholder="Search by code or name..."
          (input)="search($any($event.target).value)"
        />
      </div>

      <ul>
        <li *ngFor="let q of quals()">
          <b>{{ q.code }}</b> — {{ q.name }}
          <div *ngIf="q.description">
            <small>{{ q.description }}</small>
          </div>
        </li>
      </ul>
    </section>
  `,
  styles: [`
    .toolbar { margin:.5rem 0; }
    input { padding:.4rem .6rem; }
    ul { list-style:none; padding:0; }
    li { padding:.4rem 0; border-bottom:1px solid #eee; }
  `]
})
export class ListComponent {
  private svc = inject(QualificationService);
  quals = signal<QualificationDto[]>([]);
  query = '';

  constructor() { this.load(); }

  load() {
    const params = this.query ? { q: this.query } : undefined;
    this.svc.list(params).subscribe(res => this.quals.set(res));
  }

  search(q: string) {
    this.query = q ?? '';
    this.load();
  }
}
