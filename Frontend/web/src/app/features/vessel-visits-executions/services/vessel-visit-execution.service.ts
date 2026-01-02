// src/app/features/vessel-visits-executions/services/vessel-visit-execution.service.ts

import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';

import { VesselVisitExecutionDto, CompleteVVEDto } from '../models/vessel-visits-execution.dto';
import { VveSearchQuery, VveSearchResultDto } from '../models/vessel-visits-execution-search.dto';

/**
 * Service responsible for managing Vessel Visit Executions (VVE).
 * Handles data retrieval, creation and lifecycle completion.
 */
@Injectable({ providedIn: 'root' })
export class VesselVisitExecutionService {
  private http = inject(HttpClient);

  /** Base API endpoint for Vessel Visit Executions */
  private base = `${environment.oemApiBaseUrl}/api/oem/vves`;

  /**
   * Normalizes backend VVE response for UI consumption.
   */
  private normalize(v: any): VesselVisitExecutionDto {
    return {
      id: v.id?.value ?? v.id?.entityID ?? v.id?.asString ?? String(v.id),
      vvnId: v.vvnId,
      vesselId: v.vesselId,
      actualArrivalTime: v.actualArrivalTime,
      actualBerthTime: v.actualBerthTime,
      actualUnberthTime: v.actualUnberthTime,
      actualDepartureTime: v.actualDepartureTime,
      actualDockId: v.actualDockId,
      status: typeof v.status === 'string' ? v.status.toLowerCase() : 'in_progress',
      impactsOperations: !!v.impactsOperations
    };
  }

  /**
   * Creates a new Vessel Visit Execution (VVE).
   *
   * Backend endpoint:
   * POST /api/oem/vves/create
   */
  create(dto: { vvnId: string; vesselId: string; actualArrivalTime: string }): Observable<VesselVisitExecutionDto> {
    return this.http
      .post<any>(`${this.base}/create`, dto)
      .pipe(map(v => this.normalize(v)));
  }

  /**
   * Retrieves all Vessel Visit Executions.
   */
  listAll(): Observable<VesselVisitExecutionDto[]> {
    return this.http.get<any[]>(this.base).pipe(
      map(data => data.map(v => this.normalize(v)))
    );
  }

  /**
   * Completes a Vessel Visit Execution lifecycle.
   */
  complete(id: string, dto: CompleteVVEDto): Observable<VesselVisitExecutionDto> {
    return this.http
      .patch<any>(`${this.base}/${encodeURIComponent(id)}/complete`, dto)
      .pipe(map(v => this.normalize(v)));
  }

  /**
   * Searches Vessel Visit Executions (VVEs) with optional filters and returns
   * a list including computed metrics.
   *
   * Backend endpoint:
   * GET /api/oem/vves/search
   *
   * Important UX behavior:
   * - If the backend returns an "alert" object (no results), we return an empty list.
   * - Only real HTTP failures should be handled by the component error popup.
   */
  search(query: VveSearchQuery): Observable<VveSearchResultDto[]> {
    let params = new HttpParams();

    if (query.from) params = params.set('from', query.from);
    if (query.to) params = params.set('to', query.to);
    if (query.vesselId) params = params.set('vesselId', query.vesselId);
    if (query.status) params = params.set('status', query.status);

    return this.http.get<any>(`${this.base}/search`, { params }).pipe(
      map((response: any) => {
        // Case 1: Backend returns an array of results
        if (Array.isArray(response)) {
          return response.map(v => this.mapSearchResult(v));
        }

        // Case 2: Backend returns something like { alert: "No vessel visit executions found." }
        if (response?.alert) {
          return [];
        }

        // Fallback: unknown payload, treat as empty result set
        return [];
      })
    );
  }

  /**
   * Maps a single backend search result into a UI-friendly DTO.
   */
  private mapSearchResult(v: any): VveSearchResultDto {
    return {
      id: String(v.id),
      vvnId: v.vvnId,
      vesselId: v.vesselId,
      status: typeof v.status === 'string' ? v.status.toLowerCase() : String(v.status),

      actualArrivalTime: v.actualArrivalTime ?? null,
      actualBerthTime: v.actualBerthTime ?? null,
      actualUnberthTime: v.actualUnberthTime ?? null,
      actualDepartureTime: v.actualDepartureTime ?? null,

      actualDockId: v.actualDockId ?? null,

      waitingForBerthingMinutes: v.waitingForBerthingMinutes ?? null,
      berthOccupancyMinutes: v.berthOccupancyMinutes ?? null,
      turnaroundMinutes: v.turnaroundMinutes ?? null,

      createdAt: v.createdAt ?? null,
      updatedAt: v.updatedAt ?? null
    };
  }
}
