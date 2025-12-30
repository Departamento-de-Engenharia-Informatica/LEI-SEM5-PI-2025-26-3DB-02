import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import {
  VesselVisitExecutionDto,
  CompleteVVEDto
} from '../models/vessel-visits-execution.dto';
import { environment } from '../../../../environments/environment';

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
   * User Story 4.1.7:
   * - References an existing VVN
   * - Records vessel identifier and actual arrival time
   * - VVE ID and status are assigned by the backend
   * - Initial status is IN_PROGRESS
   *
   * @POST api/oem/vves/create
   */
  create(dto: {
    vvnId: string;
    vesselId: string;
    actualArrivalTime: string;
  }): Observable<VesselVisitExecutionDto> {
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
}
