import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { VesselVisitService } from '../services/vessel-visit.service';
import { VesselVisitDto } from '../models/vessel-visit.dto';

@Component({
  selector: 'app-vessel-visit-get-by-id',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './get-by-id.component.html',
  styleUrls: ['./get-by-id.component.scss'],
})
export class VesselVisitGetByIdComponent {
  private svc = inject(VesselVisitService);

  // input + estado
  idInput   = signal<string>('');
  loading   = signal<boolean>(false);
  error     = signal<string | null>(null);
  result    = signal<VesselVisitDto | null>(null);

  onIdInput(value: string) {
    this.idInput.set(value.trim());
  }

  fetchById(): void {
    const id = this.idInput().trim();
    if (!id) {
      this.error.set('Please enter a Vessel Visit ID.');
      this.result.set(null);
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    this.result.set(null);

    this.svc.getById(id).subscribe({
      next: v => {
        this.result.set(v);
        this.loading.set(false);
      },
      error: err => {
        this.error.set(this.readError(err));
        this.loading.set(false);
        this.result.set(null);
      }
    });
  }

  clear(): void {
    this.idInput.set('');
    this.error.set(null);
    this.loading.set(false);
    this.result.set(null);
  }

  private readError(err: any): string {
    if (!err) return 'Unknown error while fetching vessel visit.';
    if (err.status === 404) return 'No vessel visit found with that ID.';
    if (err.error?.message) return err.error.message;
    return 'Request failed. Check API and proxy settings.';
  }
}
