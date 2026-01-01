import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { VesselVisitExecutionService } from './vessel-visit-execution.service';
import { CompleteVVEDto } from '../models/vessel-visits-execution.dto';
import { environment } from '../../../../environments/environment';

describe('VesselVisitExecutionService', () => {
  let service: VesselVisitExecutionService;
  let httpMock: HttpTestingController;
  const baseUrl = `${environment.oemApiBaseUrl}/api/oem/vves`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [VesselVisitExecutionService],
    });

    service = TestBed.inject(VesselVisitExecutionService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should GET all executions and normalize them', () => {
    const mockRawData = [
      {
        id: { value: 'Visit-001' },
        status: 'IN_PROGRESS',
        vvnId: 'VVN-123'
      }
    ];

    service.listAll().subscribe(res => {
      expect(res[0].id).toBe('Visit-001');
      expect(res[0].status).toBe('in_progress');
    });

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('GET');
    req.flush(mockRawData);
  });

  it('should PATCH to complete an execution', () => {
    const vveId = 'Visit-ABC';
    const dto: CompleteVVEDto = {
      actualUnberthTime: '2025-12-26T10:00:00Z',
      actualDepartureTime: '2025-12-26T12:00:00Z'
    };

    service.complete(vveId, dto).subscribe(res => {
      expect(res.id).toBe(vveId);
    });

    const req = httpMock.expectOne(`${baseUrl}/${vveId}/complete`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual(dto);
    req.flush({ id: { value: vveId }, status: 'completed' });
  });

  it('should handle different ID formats during normalization', () => {
    const mockComplexData = [
      { id: { entityID: 'Visit-ID-01' }, status: 'IN_PROGRESS' },
      { id: { asString: 'Visit-ID-02' }, status: 'IN_PROGRESS' },
      { id: 'Visit-ID-03', status: 'IN_PROGRESS' }
    ];

    service.listAll().subscribe(res => {
      expect(res[0].id).toBe('Visit-ID-01');
      expect(res[1].id).toBe('Visit-ID-02');
      expect(res[2].id).toBe('Visit-ID-03');
    });

    const req = httpMock.expectOne(baseUrl);
    req.flush(mockComplexData);
  });

  it('should default to ongoing status if status is missing or not a string', () => {
    const mockDataWithWeirdStatus = [
      { id: { value: 'Visit-999' }, status: null },
      { id: { value: 'Visit-888' }, status: 123 }
    ];

    service.listAll().subscribe(res => {
      expect(res[0].status).toBe('in_progress');
      expect(res[1].status).toBe('in_progress');
    });

    const req = httpMock.expectOne(baseUrl);
    req.flush(mockDataWithWeirdStatus);
  });
});
