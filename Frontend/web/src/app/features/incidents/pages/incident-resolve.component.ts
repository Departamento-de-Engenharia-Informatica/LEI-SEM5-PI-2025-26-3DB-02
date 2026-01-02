import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

import { IncidentsService } from '../services/incidents.service';

@Component({
  selector: 'app-incident-resolve',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './incident-resolve.component.html',
  styleUrls: ['./incident-resolve.component.scss']
})
export class IncidentResolveComponent {
  private incidentsService = inject(IncidentsService);

  id = '';
  endTime = '';
  loading = false;

  onResolve() {
    this.loading = true;

    this.incidentsService.resolve(this.id.trim(), { endTime: new Date(this.endTime).toISOString() }).subscribe({
      next: (resolved) => {
        this.loading = false;
        Swal.fire({
          title: 'Resolved',
          text: `Incident resolved: ${resolved.id}`,
          icon: 'success',
          background: '#0f172a',
          color: '#eaf2ff',
          confirmButtonColor: '#1d4ed8'
        });
        this.reset();
      },
      error: (err) => {
        this.loading = false;
        const msg = err?.error?.error || err?.error?.message || 'Resolve failed.';
        Swal.fire({
          title: 'Resolve failed',
          text: msg,
          icon: 'error',
          background: '#1e1b1b',
          color: '#fecaca',
          confirmButtonColor: '#ef4444'
        });
      }
    });
  }

  reset() {
    this.id = '';
    this.endTime = '';
  }
}
