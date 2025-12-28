import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { GeneratePlanRequest, OperationPlans, ResourceUtilizationResult, ResourceUtilizationQuery } from '../models/operation-plans.dto';

/**
 * Service responsible for orchestrating Operation Plans.
 * It communicates with the Operation Plans API to aggregate workload and provide operational planning outputs.
 *
 * Features:
 * - Preview daily plans, generating them without persisting.
 * - Save daily plans, persisting them into OEM.
 * - Retrieve resource utilization analytics (cranes, docks, staff) for a given time window.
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

  /**
   * Generates daily operation plans for a target day and algorithm, without persisting them.
   * Useful to inspect schedules, delays, and assignments before committing them to OEM.
   *
   * Endpoint:
   * - POST /api/oem/operation-plans/preview
   *
   * Request body ({@link GeneratePlanRequest}):
   * - targetDay, The day to generate plans for, in ISO format (YYYY-MM-DD).
   * - algorithm, The planning strategy to use (e.g., 'daily', 'heuristics', 'generic').
   *
   * Response ({@link OperationPlans}):
   * - targetDay, The planning day returned by the API.
   * - algorithm, The algorithm effectively used.
   * - createdBy, User or service that generated the plan.
   * - createdAt, Timestamp of generation.
   * - totalDelayMinutes, Total delay across all planned operations.
   * - scheduledVessels, Number of vessels included in the plan.
   * - plans, Detailed plan entries with allocations and status.
   * - vvnIds, Associated vessel visit notification identifiers, when applicable.
   * - warnings, Any warnings produced by the generator, when applicable.
   *
   * @param req Planning request containing day and algorithm selection.
   * @returns An Observable emitting the generated {@link OperationPlans} preview.
   */
  preview(req: GeneratePlanRequest): Observable<OperationPlans> {
    return this.http.post<OperationPlans>(this.baseURLforPreview, req);
  }

  /**
   * Generates daily operation plans for a target day and algorithm, persisting them into OEM.
   * Intended for committing the final plan after validation through preview.
   *
   * Endpoint:
   * - POST /api/oem/operation-plans/save
   *
   * Request body ({@link GeneratePlanRequest}):
   * - targetDay, The day to generate plans for, in ISO format (YYYY-MM-DD).
   * - algorithm, The planning strategy to use (e.g., 'daily', 'heuristics', 'generic').
   *
   * Response ({@link OperationPlans}):
   * - id, Persisted operation plan identifier, when returned by the API.
   * - targetDay, The planning day returned by the API.
   * - algorithm, The algorithm effectively used.
   * - createdBy, User or service that created the persisted plan.
   * - createdAt, Timestamp of creation.
   * - totalDelayMinutes, Total delay across all planned operations.
   * - scheduledVessels, Number of vessels included in the plan.
   * - plans, Detailed plan entries with allocations and status.
   * - vvnIds, Associated vessel visit notification identifiers, when applicable.
   * - warnings, Any warnings produced during save, when applicable.
   *
   * @param req Planning request containing day and algorithm selection.
   * @returns An Observable emitting the persisted {@link OperationPlans}.
   */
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
