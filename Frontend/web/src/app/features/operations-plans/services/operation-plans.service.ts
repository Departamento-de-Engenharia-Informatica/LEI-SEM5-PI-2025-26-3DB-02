import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { GeneratePlanRequest, OperationPlans, ResourceUtilizationResult, ResourceUtilizationQuery } from '../models/operation-plans.dto';

/**
 * Service responsible for orchestrating Operation Plans.
 * * It communicates with the Operation Plans API to aggregate workload such as metrics for port resources
 * such as cranes, docks, and staff members, correlating them with vessel logistics.
 */
@Injectable({ providedIn: 'root' })
export class OperationsPlansService {
  /** Injected HttpClient to perform asynchronous API requests. */
  private http = inject(HttpClient);

  /** Base URL for the Preview endpoint. */
  private baseURLforPreview = `${environment.oemApiBaseUrl}/api/oem/operation-plans/preview`;

  /** Base URL for the Save endpoint. */
  private baseURLforSave = `${environment.oemApiBaseUrl}/api/oem/operation-plans/save`;

  /** Base URL for the Resource Utilization endpoint. */
  private baseURLforResourceUtilization = `${environment.oemApiBaseUrl}/api/oem/operation-plans/utilization`;

  preview(req: GeneratePlanRequest): Observable<OperationPlans> {
    return this.http.post<OperationPlans>(this.baseURLforPreview, req);
  }

  save(req: GeneratePlanRequest): Observable<OperationPlans> {
    return this.http.post<OperationPlans>(this.baseURLforSave, req);
  }

  /**
   * Retrieves comprehensive utilization metrics for a specific resource.
   * * The calculation considers the active work windows within the specified date range
   * and provides a detailed timeline including vessel arrival and target departure hours.
   * * @param query - An object containing the following filtering criteria:
   * @param query.resourceId - Unique domain identifier of the resource (e.g., 'RES-FDR-STS-01').
   * @param query.type - The category of the resource being analyzed ('crane', 'dock', or 'staff').
   * @param query.startDate - The starting boundary of the analysis period in ISO format (YYYY-MM-DD).
   * @param query.endDate - The ending boundary of the analysis period in ISO format (YYYY-MM-DD).
   * * @returns An Observable emitting a {@link ResourceUtilizationResult} object which includes:
   * - Total allocated hours and operation counts.
   * - A detailed list of associated plans with logistics context and delay tracking.
   */
  getUtilization(query: ResourceUtilizationQuery): Observable<ResourceUtilizationResult> {
    // Map the query object to URL search parameters for the GET request
    const params = new HttpParams()
      .set('resourceId', query.resourceId)
      .set('type', query.type)
      .set('startDate', query.startDate)
      .set('endDate', query.endDate);

    // Execute the GET request to the calculated metrics endpoint
    return this.http.get<ResourceUtilizationResult>(this.baseURLforResourceUtilization, { params });
  }
}
