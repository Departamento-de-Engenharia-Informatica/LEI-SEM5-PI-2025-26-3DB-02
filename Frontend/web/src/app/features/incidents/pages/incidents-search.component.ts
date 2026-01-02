import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

import { IncidentsService } from '../services/incidents.service';
import { IncidentTypesService } from '../../incident-types/services/incident-types.service';
import { IncidentTypeDto } from '../../incident-types/models/incident-type.dto';
import { IncidentDto } from '../models/incident.dto';
import { IncidentsSearchQuery } from '../models/incidents-search.dto';

@Component({
  selector: 'app-incidents-search',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './incidents-search.component.html',
  styleUrls: ['./incidents-search.component.scss']
})
export class IncidentsSearchComponent implements OnInit {
  private incidentsService = inject(IncidentsService);
  private typesService = inject(IncidentTypesService);

  loading = false;
  types: IncidentTypeDto[] = [];

  vesselName = '';
  incidentTypeId = '';
  severity = '';
  status = '';
  scope = '';
  dateFrom = '';
  dateTo = '';
  createdBy = '';

  results: IncidentDto[] = [];
  emptyMessage = '';

  severities = ['MINOR', 'MAJOR', 'CRITICAL'];
  statuses = ['ACTIVE', 'RESOLVED'];
  scopes = ['ALL_ONGOING', 'SPECIFIC', 'UPCOMING'];

  ngOnInit() {
    this.typesService.list().subscribe({
      next: (data) => {
        if (Array.isArray(data)) this.types = data;
        else console.warn('No incident types found:', data.message);
      },
      error: (err) => console.error('Failed to fetch incident types', err)
    });
  }

  onSearch() {
    this.loading = true;
    this.emptyMessage = '';
    this.results = [];

    const q: IncidentsSearchQuery = {
      vesselName: this.vesselName.trim() || undefined,
      incidentTypeId: this.incidentTypeId || undefined,
      severity: this.severity || undefined,
      status: this.status || undefined,
      scope: this.scope || undefined,
      dateFrom: this.dateFrom ? new Date(this.dateFrom).toISOString() : undefined,
      dateTo: this.dateTo ? new Date(this.dateTo).toISOString() : undefined,
      createdBy: this.createdBy.trim() || undefined
    };

    this.incidentsService.list(q).subscribe({
      next: (payload) => {
        this.loading = false;
        if (Array.isArray(payload)) {
          this.results = payload;
          if (!this.results.length) this.emptyMessage = 'No incidents have been found.';
        } else if (payload?.message) {
          this.emptyMessage = payload.message;
        } else {
          this.emptyMessage = 'No incidents have been found.';
        }
      },
      error: (err) => {
        this.loading = false;
        const msg = err?.error?.error || err?.error?.message || 'Search failed.';
        Swal.fire({
          title: 'Search failed',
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
    this.vesselName = '';
    this.incidentTypeId = '';
    this.severity = '';
    this.status = '';
    this.scope = '';
    this.dateFrom = '';
    this.dateTo = '';
    this.createdBy = '';
    this.results = [];
    this.emptyMessage = '';
  }

  trackById(_: number, item: IncidentDto) {
    return item.id;
  }
}
