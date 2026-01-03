import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

import { IncidentsService } from '../services/incidents.service';
import { IncidentTypesService } from '../../incident-types/services/incident-types.service';
import { IncidentTypeDto } from '../../incident-types/models/incident-type.dto';
import { CreateIncidentRequest } from '../models/incident.dto';

@Component({
  selector: 'app-incident-create',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './incident-create.component.html',
  styleUrls: ['./incident-create.component.scss']
})
export class IncidentCreateComponent implements OnInit {
  private incidentsService = inject(IncidentsService);
  private typesService = inject(IncidentTypesService);

  loading = false;
  types: IncidentTypeDto[] = [];

  id = 'INC-001';
  incidentTypeId = '';
  startTime = '';
  description = '';
  createdBy = '';
  scope = 'ALL_ONGOING';
  status = 'ACTIVE';

  affectedVveIdsText = '';
  upcomingFrom = '';
  upcomingTo = '';
  endTime = '';

  scopes = ['ALL_ONGOING', 'SPECIFIC', 'UPCOMING'];
  statuses = ['ACTIVE', 'RESOLVED'];

  ngOnInit() {
    this.typesService.list().subscribe({
      next: (data) => {
        if (Array.isArray(data)) {
          this.types = data;
          if (!this.incidentTypeId && this.types.length > 0) this.incidentTypeId = this.types[0].id;
        } else {
          console.warn('No incident types found:', data.message);
        }
      },
      error: (err) => console.error('Failed to fetch incident types', err)
    });
  }

  onCreate() {
    this.loading = true;

    const affected = this.parseCsv(this.affectedVveIdsText);

    const payload: CreateIncidentRequest = {
      id: this.id.trim(),
      incidentTypeId: this.incidentTypeId,
      startTime: new Date(this.startTime).toISOString(),
      description: this.description.trim(),
      createdBy: this.createdBy.trim(),
      scope: this.scope,
      affectedVveIds: affected,
      status: this.status,
      upcomingFrom: this.upcomingFrom ? new Date(this.upcomingFrom).toISOString() : null,
      upcomingTo: this.upcomingTo ? new Date(this.upcomingTo).toISOString() : null,
      endTime: this.endTime ? new Date(this.endTime).toISOString() : null
    };

    this.incidentsService.create(payload).subscribe({
      next: (created) => {
        this.loading = false;
        Swal.fire({
          title: 'Success!',
          text: `Incident created: ${created.id}`,
          icon: 'success',
          background: '#0f172a',
          color: '#eaf2ff',
          confirmButtonColor: '#1d4ed8'
        });
        this.reset();
      },
      error: (err) => {
        this.loading = false;
        const msg = err?.error?.error || err?.error?.message || 'Request failed.';
        Swal.fire({
          title: 'Create failed',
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
    this.id = 'INC-001';
    this.startTime = '';
    this.description = '';
    this.createdBy = '';
    this.scope = 'ALL_ONGOING';
    this.status = 'ACTIVE';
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
