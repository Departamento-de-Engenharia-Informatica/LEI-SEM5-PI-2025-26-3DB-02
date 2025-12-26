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
 * Handles data retrieval and lifecycle completion for vessel port visits.
 */
@Injectable({ providedIn: 'root' })
export class VesselVisitExecutionService {
  private http = inject(HttpClient);

  /** Base API endpoint for Vessel Visit Executions */
  private base = `${environment.oemApiBaseUrl}/api/oem/vves`;

  /**
   * Private helper to normalize the backend response object.
   * Ensures the ID and Status fields are consistently formatted for the UI.
   * * @param v - The raw execution data from the backend.
   * @returns A normalized VesselVisitExecutionDto object.
   */
  private normalize(v: any): VesselVisitExecutionDto {
    return {
      // Extracts ID from multiple possible DDD formats (Value Object or Primitive)
      id: v.id?.value ?? v.id?.entityID ?? v.id?.asString ?? String(v.id),
      vvnId: v.vvnId,
      vesselId: v.vesselId,
      actualArrivalTime: v.actualArrivalTime,
      actualBerthTime: v.actualBerthTime,
      actualUnberthTime: v.actualUnberthTime,
      actualDepartureTime: v.actualDepartureTime,
      actualDockId: v.actualDockId,
      // Ensures status is lowercase for consistent UI styling (badges/icons)
      status: typeof v.status === 'string' ? v.status.toLowerCase() : 'ongoing',
      impactsOperations: !!v.impactsOperations
    };
  }

  /**
   * Retrieves all Vessel Visit Executions.
   * * @returns An Observable of normalized VesselVisitExecutionDto array.
   * @GET api/oem/vves
   */
  listAll(): Observable<VesselVisitExecutionDto[]> {
    return this.http.get<any[]>(this.base).pipe(
      map(data => data.map(v => this.normalize(v)))
    );
  }

  /**
   * Finalizes the vessel visit lifecycle by recording departure times.
   * The record becomes read-only once this operation completes.
   * * @param id - The unique identifier of the Vessel Visit Execution.
   * @param dto - Data containing Actual Unberth and Port Departure times.
   * @returns An Observable of the updated and normalized VesselVisitExecutionDto.
   * @PATCH api/oem/vves/{id}/complete
   */
  complete(id: string, dto: CompleteVVEDto): Observable<VesselVisitExecutionDto> {
    return this.http.patch<any>(`${this.base}/${encodeURIComponent(id)}/complete`, dto).pipe(
      map(v => this.normalize(v))
    );
  }
}
