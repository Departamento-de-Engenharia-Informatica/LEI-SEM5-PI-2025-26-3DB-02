import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { OperationsPlansService } from './operation-plans.service';
import { ResourceUtilizationResult, ResourceUtilizationQuery } from '../models/operation-plans.dto';
import { environment } from '../../../../environments/environment';

describe('OperationsPlansService', () => {
  let service: OperationsPlansService;
  let httpMock: HttpTestingController;
  const baseUrlResourceUtilization = `${environment.oemApiBaseUrl}/api/oem/operation-plans/utilization`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [OperationsPlansService],
    });

    service = TestBed.inject(OperationsPlansService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should fetch utilization metrics with correct query parameters', () => {
    const mockQuery: ResourceUtilizationQuery = {
      resourceId: 'CRANE-01',
      type: 'crane',
      startDate: '2025-12-20',
      endDate: '2025-12-29'
    };

    const mockResponse: ResourceUtilizationResult = {
      resourceId: 'CRANE-01',
      resourceType: 'crane',
      period: { start: '2025-12-20', end: '2025-12-29' },
      totalAllocatedHours: 10,
      numberOfOperations: 2,
      operationPlansIdList: ['OPL-1'],
      associatedPlans: [],
      vvnIdsAssociated: ['Visit-1']
    };

    service.getUtilization(mockQuery).subscribe(res => {
      expect(res).toEqual(mockResponse);
      expect(res.totalAllocatedHours).toBe(10);
    });

    const req = httpMock.expectOne(req =>
      req.url === baseUrlResourceUtilization &&
      req.params.get('resourceId') === 'CRANE-01' &&
      req.params.get('type') === 'crane' &&
      req.params.get('startDate') === '2025-12-20' &&
      req.params.get('endDate') === '2025-12-29'
    );

    expect(req.request.method).toBe('GET');
    req.flush(mockResponse);
  });

  it('should handle server errors gracefully', () => {
    const mockQuery: ResourceUtilizationQuery = {
      resourceId: 'DOCK-01',
      type: 'dock',
      startDate: '2025-12-01',
      endDate: '2025-12-02'
    };

    service.getUtilization(mockQuery).subscribe({
      next: () => fail('should have failed with a 500 error'),
      error: (error) => {
        expect(error.status).toBe(500);
      }
    });

    const req = httpMock.expectOne(req => req.url === baseUrlResourceUtilization);
    req.flush('Internal Server Error', { status: 500, statusText: 'Server Error' });
  });

  it('should correctly encode special characters in resourceId', () => {
    const mockQuery: ResourceUtilizationQuery = {
      resourceId: 'CRANE/01-EXT',
      type: 'crane',
      startDate: '2025-12-20',
      endDate: '2025-12-21'
    };

    service.getUtilization(mockQuery).subscribe();

    const req = httpMock.expectOne(req =>
      req.params.get('resourceId') === 'CRANE/01-EXT'
    );

    expect(req.request.method).toBe('GET');
    req.flush({});
  });

  it('should return an empty set of plans if no utilization is found', () => {
    const mockQuery: ResourceUtilizationQuery = {
      resourceId: 'STAFF-99',
      type: 'staff',
      startDate: '2025-01-01',
      endDate: '2025-01-01'
    };

    const emptyResponse: Partial<ResourceUtilizationResult> = {
      resourceId: 'STAFF-99',
      totalAllocatedHours: 0,
      associatedPlans: []
    };

    service.getUtilization(mockQuery).subscribe(res => {
      expect(res.totalAllocatedHours).toBe(0);
      expect(res.associatedPlans.length).toBe(0);
    });

    const req = httpMock.expectOne(req => req.url === baseUrlResourceUtilization);
    req.flush(emptyResponse);
  });

  it('should call preview endpoint with POST and correct body', () => {
    const reqBody: any = { targetDay: '2026-01-02', algorithm: 'daily' };

    service.preview(reqBody).subscribe();

    const req = httpMock.expectOne(r => r.url === `${environment.oemApiBaseUrl}/api/oem/operation-plans/preview`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(reqBody);
    req.flush({});
  });

  it('should call save endpoint with POST and correct body', () => {
    const reqBody: any = { targetDay: '2026-01-02', algorithm: 'daily' };

    service.save(reqBody).subscribe();

    const req = httpMock.expectOne(r => r.url === `${environment.oemApiBaseUrl}/api/oem/operation-plans/save`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(reqBody);
    req.flush({});
  });

  it('should fetch all operation plans', () => {
    service.listAllOperationPlans().subscribe(res => {
      expect(Array.isArray(res)).toBeTrue();
    });

    const req = httpMock.expectOne(r => r.url === `${environment.oemApiBaseUrl}/api/oem/operation-plans/all`);
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('should fetch operation plans by date with correct query params', () => {
    service.listOperationPlans('2026-01-01', '2026-01-02').subscribe();

    const req = httpMock.expectOne(r =>
      r.url === `${environment.oemApiBaseUrl}/api/oem/operation-plans/listOperationPlansByDate` &&
      r.params.get('startDate') === '2026-01-01' &&
      r.params.get('endDate') === '2026-01-02'
    );

    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('should fetch VVNs without an associated Operation Plan', () => {
    service.listMissingPlans('2026-01-01').subscribe(res => {
      expect(res).toBeDefined();
    });

    const req = httpMock.expectOne(r =>
      r.url === `${environment.oemApiBaseUrl}/api/oem/operation-plans/missing` &&
      r.params.get('date') === '2026-01-01'
    );

    expect(req.request.method).toBe('GET');
    req.flush([]);
  });


  it('should regenerate plans for a day and include x-user-email header', () => {
    const body = { date: '2026-01-01', algorithm: 'daily' as const };

    service.regeneratePlansForDay(body as any).subscribe();

    const req = httpMock.expectOne(r => r.url === `${environment.oemApiBaseUrl}/api/oem/operation-plans/regenerate`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    expect(req.request.headers.get('x-user-email')).toBe('ui-user@example.com');
    req.flush({});
  });

  it('should update an operation plan by VVN and include x-user-email header', () => {
    const planId = 'OP-10';
    const vvnId = 'VVN-99';
    const body = { any: 'payload' };

    service.updateOperationPlan(planId, vvnId, body).subscribe();

    const req = httpMock.expectOne(r =>
      r.url === `${environment.oemApiBaseUrl}/api/oem/operation-plans/${planId}/vvns/${vvnId}`
    );

    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(body);
    expect(req.request.headers.get('x-user-email')).toBe('ui-user@example.com');
    req.flush({});
  });

});
