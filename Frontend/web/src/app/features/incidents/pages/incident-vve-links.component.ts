import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

import { IncidentsService } from '../services/incidents.service';

@Component({
  selector: 'app-incident-vve-links',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './incident-vve-links.component.html',
  styleUrls: ['./incident-vve-links.component.scss']
})
export class IncidentVveLinksComponent {
  private incidentsService = inject(IncidentsService);

  incidentId = '';
  vveId = '';
  loading = false;

  onAttach() {
    this.loading = true;
    this.incidentsService.attachVve(this.incidentId.trim(), { vveId: this.vveId.trim() }).subscribe({
      next: (r) => {
        this.loading = false;
        Swal.fire({
          title: 'Attached',
          text: `VVE attached: ${r.attached}`,
          icon: 'success',
          background: '#0f172a',
          color: '#eaf2ff',
          confirmButtonColor: '#1d4ed8'
        });
        this.reset();
      },
      error: (err) => {
        this.loading = false;
        const msg = err?.error?.error || err?.error?.message || 'Attach failed.';
        Swal.fire({
          title: 'Attach failed',
          text: msg,
          icon: 'error',
          background: '#1e1b1b',
          color: '#fecaca',
          confirmButtonColor: '#ef4444'
        });
      }
    });
  }

  onDetach() {
    this.loading = true;
    this.incidentsService.detachVve(this.incidentId.trim(), { vveId: this.vveId.trim() }).subscribe({
      next: (r) => {
        this.loading = false;
        Swal.fire({
          title: 'Detached',
          text: `VVE detached: ${r.detached}`,
          icon: 'success',
          background: '#0f172a',
          color: '#eaf2ff',
          confirmButtonColor: '#1d4ed8'
        });
        this.reset();
      },
      error: (err) => {
        this.loading = false;
        const msg = err?.error?.error || err?.error?.message || 'Detach failed.';
        Swal.fire({
          title: 'Detach failed',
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
    this.incidentId = '';
    this.vveId = '';
  }
}
