import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  AttachDetachVveRequest,
  CreateIncidentRequest,
  IncidentDto,
  ResolveIncidentRequest,
  UpdateIncidentRequest
} from '../models/incident.dto';
import { IncidentsSearchQuery } from '../models/incidents-search.dto';

/**
 * Service responsible for Incidents lifecycle operations.
 */
@Injectable({ providedIn: 'root' })
export class IncidentsService {
  private http = inject(HttpClient);

  /** Base API endpoint for Incidents */
  private base = `${environment.oemApiBaseUrl}/api/oem/incidents`;

  /**
   * Creates a new Incident.
   * POST /api/oem/incidents
   */
  create(dto: CreateIncidentRequest): Observable<IncidentDto> {
    return this.http.post<IncidentDto>(this.base, dto);
  }

  /**
   * Lists incidents with optional filters.
   * GET /api/oem/incidents
   */
  list(query: IncidentsSearchQuery): Observable<IncidentDto[]> {
    let params = new HttpParams();

    if (query.vesselName) params = params.set('vesselName', query.vesselName);
    if (query.incidentTypeId) params = params.set('incidentTypeId', query.incidentTypeId);
    if (query.severity) params = params.set('severity', query.severity);
    if (query.status) params = params.set('status', query.status);
    if (query.scope) params = params.set('scope', query.scope);
    if (query.dateFrom) params = params.set('dateFrom', query.dateFrom);
    if (query.dateTo) params = params.set('dateTo', query.dateTo);
    if (query.createdBy) params = params.set('createdBy', query.createdBy);

    return this.http.get<IncidentDto[]>(this.base, { params });
  }

  /**
   * Gets a single incident by id.
   * GET /api/oem/incidents/{id}
   */
  getById(id: string): Observable<IncidentDto> {
    return this.http.get<IncidentDto>(`${this.base}/${encodeURIComponent(id)}`);
  }

  /**
   * Updates an incident by id.
   * PUT /api/oem/incidents/{id}
   */
  update(id: string, dto: UpdateIncidentRequest): Observable<IncidentDto> {
    return this.http.put<IncidentDto>(`${this.base}/${encodeURIComponent(id)}`, dto);
  }

  /**
   * Resolves an incident by id.
   * PATCH /api/oem/incidents/{id}/resolve
   */
  resolve(id: string, dto: ResolveIncidentRequest): Observable<IncidentDto> {
    return this.http.patch<IncidentDto>(`${this.base}/${encodeURIComponent(id)}/resolve`, dto);
  }

  /**
   * Attaches a VVE to an incident.
   * PATCH /api/oem/incidents/{id}/attach-vve
   */
  attachVve(id: string, dto: AttachDetachVveRequest): Observable<{ attached: boolean }> {
    return this.http.patch<{ attached: boolean }>(
      `${this.base}/${encodeURIComponent(id)}/attach-vve`,
      dto
    );
  }

  /**
   * Detaches a VVE from an incident.
   * PATCH /api/oem/incidents/{id}/detach-vve
   */
  detachVve(id: string, dto: AttachDetachVveRequest): Observable<{ detached: boolean }> {
    return this.http.patch<{ detached: boolean }>(
      `${this.base}/${encodeURIComponent(id)}/detach-vve`,
      dto
    );
  }

  /**
   * Deletes an incident by id.
   * DELETE /api/oem/incidents/{id}
   */
  delete(id: string): Observable<{ deleted: boolean }> {
    return this.http.delete<{ deleted: boolean }>(`${this.base}/${encodeURIComponent(id)}`);
  }
}
