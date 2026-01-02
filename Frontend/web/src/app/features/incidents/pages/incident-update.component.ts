import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

import { IncidentsService } from '../services/incidents.service';
import { IncidentTypesService } from '../../incident-types/services/incident-types.service';
import { IncidentTypeDto } from '../../incident-types/models/incident-type.dto';
import { UpdateIncidentRequest } from '../models/incident.dto';

@Component({
  selector: 'app-incident-update',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './incident-update.component.html',
  styleUrls: ['./incident-update.component.scss']
})
export class IncidentUpdateComponent implements OnInit {
  private incidentsService = inject(IncidentsService);
  private typesService = inject(IncidentTypesService);

  loading = false;
  types: IncidentTypeDto[] = [];

  id = '';
  description = '';
  incidentTypeId = '';
  scope = '';
  status = '';
  affectedVveIdsText = '';
  upcomingFrom = '';
  upcomingTo = '';
  endTime = '';

  scopes = ['ALL_ONGOING', 'SPECIFIC', 'UPCOMING'];
  statuses = ['ACTIVE', 'RESOLVED'];

  ngOnInit() {
    this.typesService.list().subscribe({
      next: (data) => {
        if (Array.isArray(data)) this.types = data;
        else this.types = [];
      },
      error: (err) => console.error(err)
    });
  }

  onUpdate() {
    this.loading = true;

    const payload: UpdateIncidentRequest = {
      description: this.description.trim() || undefined,
      incidentTypeId: this.incidentTypeId || undefined,
      scope: this.scope || undefined,
      status: this.status || undefined,
      affectedVveIds: this.affectedVveIdsText.trim() ? this.parseCsv(this.affectedVveIdsText) : undefined,
      upcomingFrom: this.upcomingFrom ? new Date(this.upcomingFrom).toISOString() : undefined,
      upcomingTo: this.upcomingTo ? new Date(this.upcomingTo).toISOString() : undefined,
      endTime: this.endTime ? new Date(this.endTime).toISOString() : undefined
    };

    this.incidentsService.update(this.id.trim(), payload).subscribe({
      next: (updated) => {
        this.loading = false;
        Swal.fire({
          title: 'Updated',
          text: `Incident updated: ${updated.id}`,
          icon: 'success',
          background: '#0f172a',
          color: '#eaf2ff',
          confirmButtonColor: '#1d4ed8'
        });
        this.reset();
      },
      error: (err) => {
        this.loading = false;
        const msg = err?.error?.error || err?.error?.message || 'Update failed.';
        Swal.fire({
          title: 'Update failed',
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
    this.description = '';
    this.incidentTypeId = '';
    this.scope = '';
    this.status = '';
    this.affectedVveIdsText = '';
    this.upcomingFrom = '';
    this.upcomingTo = '';
    this.endTime = '';
  }

  private parseCsv(value: string): string[] {
    const v = (value ?? '').trim();
    if (!v) return [];
    return v.split(',').map(x => x.trim()).filter(x => !!x);
  }
}
