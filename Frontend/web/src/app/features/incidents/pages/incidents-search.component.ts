// incidents-search.component.ts
import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

import { IncidentsService } from '../services/incidents.service';
import { IncidentTypesService } from '../../incident-types/services/incident-types.service';
import { IncidentTypeDto } from '../../incident-types/models/incident-type.dto';
import { IncidentDto } from '../models/incident.dto';
import { IncidentsSearchQuery } from '../models/incidents-search.dto';

type ApiMessage = { message: string };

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
  deletingId: string | null = null;

  types: IncidentTypeDto[] = [];

  incidentId = '';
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
      next: (data: any) => {
        if (Array.isArray(data)) this.types = data as IncidentTypeDto[];
        else console.warn('No incident types found:', (data as ApiMessage)?.message);
      },
      error: (err) => console.error('Failed to fetch incident types', err)
    });
  }

  private hasMessage(x: unknown): x is ApiMessage {
    return !!x && typeof x === 'object' && 'message' in x && typeof (x as any).message === 'string';
  }

  onSearch() {
    this.loading = true;
    this.emptyMessage = '';
    this.results = [];

    const id = this.incidentId.trim();
    if (id) {
      this.incidentsService.getById(id).subscribe({
        next: (incident: IncidentDto) => {
          this.loading = false;
          this.results = [incident];
        },
        error: (err) => {
          this.loading = false;
          const msg = err?.error?.error || err?.error?.message || 'Incident not found.';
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
      return;
    }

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
      next: (payload: IncidentDto[] | ApiMessage) => {
        this.loading = false;

        if (Array.isArray(payload)) {
          this.results = payload;
          if (!this.results.length) this.emptyMessage = 'No incidents have been found.';
          return;
        }

        if (this.hasMessage(payload)) {
          this.emptyMessage = payload.message;
          return;
        }

        this.emptyMessage = 'No incidents have been found.';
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

  onDelete(row: IncidentDto) {
    Swal.fire({
      title: 'Delete incident?',
      text: `This will permanently delete ${row.id}.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
      background: '#1e1b1b',
      color: '#e5e7eb',
      confirmButtonColor: '#ef4444'
    }).then((r) => {
      if (!r.isConfirmed) return;

      this.deletingId = row.id;

      this.incidentsService.delete(row.id).subscribe({
        next: () => {
          this.results = this.results.filter(x => x.id !== row.id);
          if (!this.results.length) this.emptyMessage = 'No incidents have been found.';
          this.deletingId = null;

          Swal.fire({
            title: 'Deleted',
            text: `Incident ${row.id} was deleted.`,
            icon: 'success',
            background: '#1e1b1b',
            color: '#bbf7d0',
            confirmButtonColor: '#22c55e'
          });
        },
        error: (err) => {
          this.deletingId = null;
          const msg =
            err?.error?.error ||
            err?.error?.message ||
            (err?.status === 409 ? 'Conflict, incident may be locked.' : 'Delete failed.');

          Swal.fire({
            title: 'Delete failed',
            text: msg,
            icon: 'error',
            background: '#1e1b1b',
            color: '#fecaca',
            confirmButtonColor: '#ef4444'
          });
        }
      });
    });
  }

  reset() {
    this.incidentId = '';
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
