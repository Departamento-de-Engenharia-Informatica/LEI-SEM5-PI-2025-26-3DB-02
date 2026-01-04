import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import {map, Observable} from 'rxjs';
import { AuthService } from '@auth0/auth0-angular';
import { environment } from '../../../../environments/environment';
import {DailyPlanDto, RebalanceResultDto, ScheduleDailyRequestDto} from '../models/planning.dto';
import {switchMap} from 'rxjs/operators';


@Injectable({ providedIn: 'root' })
export class PlanningService {
  private http = inject(HttpClient);
  private service = inject(AuthService);
  private planningBase = environment.planningApiBaseUrl;

  constructor(private auth: AuthService) {}

  private getAuthHeaders(): Observable<HttpHeaders> {
    return this.auth.idTokenClaims$.pipe(
      map((token) => new HttpHeaders().set('Authorization', `Bearer ${token}`))
    );
  }

  // POST: api/planning/schedule/daily
  computeDailySchedule(date: string): Observable<DailyPlanDto> {
    const requestBody: ScheduleDailyRequestDto = { date };
    return this.getAuthHeaders().pipe(
      switchMap((headers) =>
        this.http.post<DailyPlanDto>(`${this.planningBase}/api/planning/schedule/daily`, requestBody, { headers })
      )
    );
  }

  // POST: api/planning/schedule/dailyHeuristics
  computeDailyScheduleHeuristics(date: string): Observable<DailyPlanDto> {
    const requestBody: ScheduleDailyRequestDto = { date };
    return this.getAuthHeaders().pipe(
      switchMap((headers) =>
        this.http.post<DailyPlanDto>(`${this.planningBase}/api/planning/schedule/dailyHeuristics`, requestBody, { headers })
      )
    );
  }

  // POST: api/planning/schedule/rebalance/docks
  computeDockRebalance(date: string): Observable<RebalanceResultDto> {
    const requestBody: ScheduleDailyRequestDto = { date };
    return this.getAuthHeaders().pipe(
      switchMap((headers) =>
        this.http.post<RebalanceResultDto>(`${this.planningBase}/api/planning/schedule/rebalance/docks`, requestBody, { headers })
      )
    );
  }

  // POST: api/planning/dailyMultipleResources
  computeDailyMultipleResources(date: string): Observable<DailyPlanDto> {
    const requestBody: ScheduleDailyRequestDto = { date };
    return this.getAuthHeaders().pipe(
      switchMap((headers) =>
        this.http.post<DailyPlanDto>(`${this.planningBase}/api/planning/schedule/dailyMultipleResources`, requestBody, { headers })
      )
    );
  }

  // POST: api/planning/dailyGenetic
  computeDailyGenetic(date: string): Observable<DailyPlanDto> {
    const requestBody: ScheduleDailyRequestDto = { date };
    return this.getAuthHeaders().pipe(
      switchMap((headers) =>
        this.http.post<DailyPlanDto>(`${this.planningBase}/api/planning/schedule/dailyGenetic`, requestBody, { headers })
      )
    );
  }

  // POST: api/planning/dailyGeneticMultipleResources
  computeDailyGeneticMultipleResources(date: string): Observable<DailyPlanDto> {
    const requestBody: ScheduleDailyRequestDto = { date };
    return this.getAuthHeaders().pipe(
      switchMap((headers) =>
        this.http.post<DailyPlanDto>(`${this.planningBase}/api/planning/schedule/dailyGeneticMultipleResources`, requestBody, { headers })
      )
    );
  }
}
