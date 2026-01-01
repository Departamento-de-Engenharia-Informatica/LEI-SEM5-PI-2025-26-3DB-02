import { TestBed } from '@angular/core/testing';
import { PlanningService } from './planning.service';
import {
  HttpClientTestingModule,
  HttpTestingController
} from '@angular/common/http/testing';
import { environment } from '../../../../environments/environment';
import { of } from 'rxjs';
import { DailyPlanDto, ScheduleDailyRequestDto } from '../models/planning.dto';
import { AuthService } from '@auth0/auth0-angular';

describe('PlanningService', () => {
  let service: PlanningService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    // Mock AuthService – we only need idTokenClaims$
    const authServiceMock = {
      idTokenClaims$: of({ sub: 'test-user' } as any)
    } as unknown as AuthService;

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        PlanningService,
        { provide: AuthService, useValue: authServiceMock }
      ]
    });

    service = TestBed.inject(PlanningService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should send the correct headers for computeDailySchedule', () => {
    const mockResponse: DailyPlanDto = {
      date: '2025-11-21',
      totalDelayMinutes: 0,
      scheduledVessels: 10,
      assignments: [],
      warnings: []
    };

    const requestBody: ScheduleDailyRequestDto = { date: '2025-11-21' };

    service.computeDailySchedule('2025-11-21').subscribe((data) => {
      expect(data).toEqual(mockResponse);
    });

    const req = httpMock.expectOne(
      `${environment.planningApiBaseUrl}/api/planning/schedule/daily`
    );
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(requestBody);
    expect(req.request.headers.has('Authorization')).toBeTrue();
    req.flush(mockResponse);
  });

  it('should handle errors for computeDailySchedule', () => {
    const errorMessage = 'Error calculating daily schedule.';

    service.computeDailySchedule('2025-11-21').subscribe({
      next: () => fail('should have failed with the error'),
      error: (error) => {
        expect(error.error).toBe(errorMessage);
        expect(error.status).toBe(500);
      }
    });

    const req = httpMock.expectOne(
      `${environment.planningApiBaseUrl}/api/planning/schedule/daily`
    );
    req.flush(errorMessage, { status: 500, statusText: 'Server Error' });
  });

  it('should send the correct headers for computeDailyHeuristics', () => {
    const mockResponse: DailyPlanDto = {
      date: '2025-11-21',
      totalDelayMinutes: 0,
      scheduledVessels: 10,
      assignments: [],
      warnings: []
    };

    const requestBody: ScheduleDailyRequestDto = { date: '2025-11-21' };

    service.computeDailyScheduleHeuristics('2025-11-21').subscribe((data) => {
      expect(data).toEqual(mockResponse);
    });

    const req = httpMock.expectOne(
      `${environment.planningApiBaseUrl}/api/planning/schedule/dailyHeuristics`
    );
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(requestBody);
    expect(req.request.headers.has('Authorization')).toBeTrue();
    req.flush(mockResponse);
  });

  it('should handle errors for computeDailyHeuristics', () => {
    const errorMessage = 'Error calculating heuristic daily schedule.';

    service.computeDailyScheduleHeuristics('2025-11-21').subscribe({
      next: () => fail('should have failed with the error'),
      error: (error) => {
        expect(error.error).toBe(errorMessage);
        expect(error.status).toBe(500);
      }
    });

    const req = httpMock.expectOne(
      `${environment.planningApiBaseUrl}/api/planning/schedule/dailyHeuristics`
    );
    req.flush(errorMessage, { status: 500, statusText: 'Server Error' });
  });

  it('should send the correct headers for computeDailyMultipleResources', () => {
    const mockResponse: DailyPlanDto = {
      date: '2026-01-01',
      totalDelayMinutes: 0,
      scheduledVessels: 5,
      assignments: [],
      warnings: []
    };

    const requestBody: ScheduleDailyRequestDto = { date: '2026-01-01' };

    service.computeDailyMultipleResources('2026-01-01').subscribe((data) => {
      expect(data).toEqual(mockResponse);
    });

    const req = httpMock.expectOne(
      `${environment.planningApiBaseUrl}/api/planning/schedule/dailyMultipleResources`
    );
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(requestBody);
    expect(req.request.headers.has('Authorization')).toBeTrue();
    req.flush(mockResponse);
  });

  it('should send the correct headers for computeDailyGenetic', () => {
    const mockResponse: DailyPlanDto = {
      date: '2026-01-01',
      totalDelayMinutes: 10,
      scheduledVessels: 8,
      assignments: [],
      warnings: []
    };

    const requestBody: ScheduleDailyRequestDto = { date: '2026-01-01' };

    service.computeDailyGenetic('2026-01-01').subscribe((data) => {
      expect(data).toEqual(mockResponse);
    });

    const req = httpMock.expectOne(
      `${environment.planningApiBaseUrl}/api/planning/schedule/dailyGenetic`
    );
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(requestBody);
    expect(req.request.headers.has('Authorization')).toBeTrue();
    req.flush(mockResponse);
  });

  it('should handle errors for new algorithms', () => {
    const errorMessage = 'Error calculating schedule.';

    service.computeDailyGenetic('2026-01-01').subscribe({
      next: () => fail('should have failed'),
      error: (error) => {
        expect(error.status).toBe(400);
      }
    });

    const req = httpMock.expectOne(
      `${environment.planningApiBaseUrl}/api/planning/schedule/dailyGenetic`
    );
    req.flush(errorMessage, { status: 400, statusText: 'Bad Request' });
  });
});
