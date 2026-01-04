import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';

import { VveSearchQuery, VveSearchResultDto } from '../models/vessel-visits-execution-search.dto';
import { VesselVisitExecutionDto, CompleteVVEDto } from '../models/vessel-visits-execution.dto';
import { AddExecutedOperationRequestDto } from '../models/vve-executed-operations.dto';
import { OperationPlans } from '../../operations-plans/models/operation-plans.dto';



/**
 * Service responsible for managing Vessel Visit Executions (VVE).
 */
@Injectable({ providedIn: 'root' })
export class VesselVisitExecutionService {
  private http = inject(HttpClient);

  /** Base API endpoint for Vessel Visit Executions. */
  private base = `${environment.oemApiBaseUrl}/api/oem/vves`;

  /** Normalizes backend VVE response for UI consumption. */
  private normalize(v: any): VesselVisitExecutionDto {
    const src = v?.props ?? v; // supports both { props: {...} } and flat payloads

    const rawId = v?.id?.value ?? v?.id?.entityID ?? v?.id?.asString ?? v?.id ?? src?.id;
    const rawStatus = src?.status;

    const impacts =
      src?.impactsOperations ??
      v?.impactsOperations ??
      src?.impactsOperation ??
      v?.impactsOperation;

    return {
      id: String(rawId),
      vvnId: src?.vvnId,
      vesselId: src?.vesselId,
      actualArrivalTime: src?.actualArrivalTime,
      actualBerthTime: src?.actualBerthTime ?? null,
      actualUnberthTime: src?.actualUnberthTime ?? null,
      actualDepartureTime: src?.actualDepartureTime ?? null,
      actualDockId: src?.actualDockId,
      status: typeof rawStatus === 'string' ? rawStatus.toLowerCase() : String(rawStatus ?? 'in_progress'),
      impactsOperations: impacts === true || impacts === 'true' || impacts === 1,
      executedOperations: Array.isArray(src?.executedOperations) ? src.executedOperations : undefined
    };
  }



  /** Creates a new VVE. */
  create(dto: { vvnId: string; vesselId: string; actualArrivalTime: string }): Observable<VesselVisitExecutionDto> {
    return this.http.post<any>(`${this.base}/create`, dto).pipe(map(v => this.normalize(v)));
  }

  /** Lists all VVEs. */
  listAll(): Observable<VesselVisitExecutionDto[]> {
    return this.http.get<any[]>(this.base).pipe(map(list => list.map(v => this.normalize(v))));
  }

  /** Completes a VVE. */
  complete(id: string, dto: CompleteVVEDto): Observable<VesselVisitExecutionDto> {
    return this.http
      .patch<any>(`${this.base}/${encodeURIComponent(id)}/complete`, dto)
      .pipe(map(v => this.normalize(v)));
  }

  /** Searches VVEs with optional filters. */
  search(query: VveSearchQuery): Observable<VveSearchResultDto[]> {
    let params = new HttpParams();
    if (query.from) params = params.set('from', query.from);
    if (query.to) params = params.set('to', query.to);
    if (query.vesselId) params = params.set('vesselId', query.vesselId);
    if (query.status) params = params.set('status', query.status);

    return this.http.get<any>(`${this.base}/search`, { params }).pipe(
      map((response: any) => {
        if (Array.isArray(response)) return response.map(v => this.mapSearchResult(v));
        if (response?.alert) return [];
        return [];
      })
    );
  }

  /** Maps a single backend search result into a UI-friendly DTO. */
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

  /** Adds an executed operation to a VVE. */
  addExecutedOperation(vveId: string, dto: AddExecutedOperationRequestDto): Observable<VesselVisitExecutionDto> {
    return this.http
      .patch<any>(`${this.base}/${encodeURIComponent(vveId)}/executed-operations`, dto)
      .pipe(map(v => this.normalize(v)));
  }

  /** Gets the parent Operation Plan of a VVE. */
  getParentOperationPlan(vveId: string): Observable<any> {
    return this.http.get<any>(`${this.base}/${encodeURIComponent(vveId)}/parent-operation-plan`);
  }

  findPlanByVvnId(vvnId: string) {
    return this.listAllOperationPlans();
  }

  /** Lists all Operation Plans. */
  listAllOperationPlans(): Observable<OperationPlans[]> {
    const url = `${environment.oemApiBaseUrl}/api/oem/operation-plans/all`;
    return this.http.get<OperationPlans[]>(url);
  }


}
