import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { VesselVisitService } from '../services/vessel-visit.service';
import { VesselVisitDto } from '../models/vessel-visit.dto';

@Component({
  selector: 'app-vessel-visit-list',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.scss'],
})
export class VesselVisitListComponent {
  private svc = inject(VesselVisitService);

  // Signals for visit list, loading state and error state
  visits       = signal<VesselVisitDto[]>([]);
  loading         = signal<boolean>(false);
  error        = signal<string | null>(null);

  // Function to load all Vessel Visits
  loadAllVisits(): void {
    this.loading.set(true);
    this.error.set(null);

    this.svc.getAll().subscribe({
      next: data => {
        this.visits.set(data);
        this.loading.set(false);
      },
      error: err => {
        this.visits.set([]);
        this.error.set(err?.error?.message || 'Failed to load vessel visits.');
        this.loading.set(false);
      }
    });
  }
}

