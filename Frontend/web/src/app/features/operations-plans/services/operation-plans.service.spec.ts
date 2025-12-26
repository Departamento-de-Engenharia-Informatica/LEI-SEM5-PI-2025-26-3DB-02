import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import {OperationsPlansService } from './operation-plans.service';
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
});
