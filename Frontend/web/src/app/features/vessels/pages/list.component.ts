import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { VesselService } from '../services/vessel.service';
import { VesselDto } from '../models/vessel.dto';

@Component({
  standalone: true,
  selector: 'app-vessel-list',
  imports: [CommonModule],
  template: `
    <section class="vessel-list">
      <h2>Vessels</h2>
      <ul>
        <li *ngFor="let v of vessels()">
          <strong>{{ v.name }}</strong>
          <small>({{ v.vesselType.name }})</small><br />
          Priority: {{ v.priority }} |
          Operator: {{ v.operator }} |
          Owner: {{ v.ownerId }}
        </li>
      </ul>
    </section>
  `
})
export class ListComponent {
  private svc = inject(VesselService);
  vessels = signal<VesselDto[]>([]);

  constructor() {
    this.load();
  }

  load() {
    this.svc.list().subscribe(data => this.vessels.set(data));
  }
}
