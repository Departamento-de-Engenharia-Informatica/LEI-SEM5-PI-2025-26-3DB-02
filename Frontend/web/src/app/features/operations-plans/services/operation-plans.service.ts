import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  GeneratePlanRequest,
  OperationPlans,
  ResourceUtilizationResult,
  ResourceUtilizationQuery,
  VvnWithoutOperationPlan,
  RegeneratePlansRequest,
  RegeneratePlansResult
} from '../models/operation-plans.dto';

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

  private baseURLforAll = `${environment.oemApiBaseUrl}/api/oem/operation-plans/all`;
  private baseURLforListByDate = `${environment.oemApiBaseUrl}/api/oem/operation-plans/listOperationPlansByDate`;

  /** Base URL for updating an operation plan by VVN. */
  private baseURLforUpdate = `${environment.oemApiBaseUrl}/api/oem/operation-plans`;

  /** Base URL for missing plans endpoint (VVNs without an associated Operation Plan). */
  private baseURLforMissingPlans = `${environment.oemApiBaseUrl}/api/oem/operation-plans/missing`;

  /** Base URL for regenerating all plans for a day. */
  private baseURLforRegenerate = `${environment.oemApiBaseUrl}/api/oem/operation-plans/regenerate`;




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

  /**
   * Retrieves operation plans filtered by a specific date range.
   *
   * Endpoint:
   * - GET /api/oem/operation-plans/listOperationPlansByDate
   *
   * Query Parameters:
   * - startDate: Start of the period (inclusive), in ISO format YYYY-MM-DD.
   * - endDate: End of the period (inclusive), in ISO format YYYY-MM-DD.
   *
   * Response:
   * - An array of {@link OperationPlans} objects representing all plans
   *   that fall within the specified date range.
   *
   * @param startDate The starting date of the range to filter operation plans (YYYY-MM-DD).
   * @param endDate The ending date of the range to filter operation plans (YYYY-MM-DD).
   * @returns An Observable that emits an array of {@link OperationPlans}.
   */
  listOperationPlans(startDate: string, endDate: string): Observable<OperationPlans[]> {
    const params = new HttpParams()
      .set('startDate', startDate)
      .set('endDate', endDate);

    return this.http.get<OperationPlans[]>(this.baseURLforListByDate, { params });
  }

  /**
   * Returns all operation plans regardless of date.
   *
   * Endpoint:
   * - GET /api/oem/operation-plans/all
   *
   * @returns An Observable emitting an array of all {@link OperationPlans}.
   */
  listAllOperationPlans(): Observable<OperationPlans[]> {
    return this.http.get<OperationPlans[]>(this.baseURLforAll);
  }

  updateOperationPlan(operationalPlanId: string, vvnId: string, body: any) {
    return this.http.put(
      `${this.baseURLforUpdate}/${operationalPlanId}/vvns/${vvnId}`,
      body,
      {
        headers: {
          'x-user-email': 'ui-user@example.com'
        }
      }
    );
  }

  /**
   * Retrieves VVNs without an associated Operation Plan for a given day.
   *
   * Backend:
   * - GET /api/oem/operation-plans/missing?date=YYYY-MM-DD
   */
  listMissingPlans(date: string): Observable<VvnWithoutOperationPlan[]> {
    const params = new HttpParams().set('date', date);
    const url = `${environment.oemApiBaseUrl}/api/oem/operation-plans/missing`;
    return this.http.get<VvnWithoutOperationPlan[]>(url, { params });
  }


  /**
   * Regenerates all Operation Plans for a given day using a selected algorithm.
   *
   * Backend:
   * - POST /api/oem/operation-plans/regenerate
   * Body:
   * - { date, algorithm }
   */
  regeneratePlansForDay(req: RegeneratePlansRequest): Observable<RegeneratePlansResult> {
    return this.http.post<RegeneratePlansResult>(this.baseURLforRegenerate, req, {
      headers: { 'x-user-email': 'ui-user@example.com' }
    });
  }

  /**
   * Updates a specific operation plan item by VVN.
   */
  updatePlanItem(operationalPlanId: string, vvnId: string, body: any) {
    return this.http.put<any>(
      `${this.baseURLforUpdate}/${encodeURIComponent(operationalPlanId)}/vvns/${encodeURIComponent(vvnId)}`,
      body,
      {
        headers: {
          'x-user-email': 'ui-user@example.com'
        }
      }
    );
  }
}
