import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { VesselVisitExecutionService } from './vessel-visit-execution.service';
import { CompleteVVEDto } from '../models/vessel-visits-execution.dto';
import { environment } from '../../../../environments/environment';
import { VveSearchQuery } from '../models/vessel-visits-execution-search.dto';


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

  it('should GET search results and map them (array response)', () => {
    const query: VveSearchQuery = {
      from: '2025-12-25T00:00:00Z',
      to: '2025-12-26T00:00:00Z',
      vesselId: 'Ever Summit',
      status: 'IN_PROGRESS'
    };

    const mockSearchResponse = [
      {
        id: 'Visit-1',
        vvnId: 'VVN-1',
        vesselId: 'Ever Summit',
        status: 'IN_PROGRESS',
        actualArrivalTime: '2025-12-25T08:30:00Z',
        actualDepartureTime: '2025-12-25T20:30:00Z',
        actualDockId: 'Dock-1',
        waitingForBerthingMinutes: 10,
        berthOccupancyMinutes: 200,
        turnaroundMinutes: 210,
        createdAt: '2025-12-25T08:31:00Z',
        updatedAt: '2025-12-25T20:31:00Z'
      }
    ];

    service.search(query).subscribe(res => {
      expect(res.length).toBe(1);
      expect(res[0].id).toBe('Visit-1');
      expect(res[0].vvnId).toBe('VVN-1');
      expect(res[0].vesselId).toBe('Ever Summit');
      expect(res[0].status).toBe('in_progress'); // normalized
      expect(res[0].actualDockId).toBe('Dock-1');
      expect(res[0].waitingForBerthingMinutes).toBe(10);
      expect(res[0].berthOccupancyMinutes).toBe(200);
      expect(res[0].turnaroundMinutes).toBe(210);
    });

    const req = httpMock.expectOne(r => r.method === 'GET' && r.url === `${baseUrl}/search`);
    expect(req.request.method).toBe('GET');

    const params = req.request.params;
    expect(params.get('from')).toBe(query.from ?? null);
    expect(params.get('to')).toBe(query.to ?? null);
    expect(params.get('vesselId')).toBe(query.vesselId ?? null);
    expect(params.get('status')).toBe(query.status ?? null);

    req.flush(mockSearchResponse);
  });


  it('should return empty list when backend responds with alert object', () => {
    const query: VveSearchQuery = {
      from: '2025-12-25T00:00:00Z'
    };

    service.search(query).subscribe(res => {
      expect(res).toEqual([]);
    });

    const req = httpMock.expectOne(r => r.method === 'GET' && r.url === `${baseUrl}/search`);
    req.flush({ alert: 'No vessel visit executions found.' });
  });


  it('should return empty list when backend responds with unknown object', () => {
    const query: VveSearchQuery = {};

    service.search(query).subscribe(res => {
      expect(res).toEqual([]);
    });

    const req = httpMock.expectOne(r => r.method === 'GET' && r.url === `${baseUrl}/search`);
    req.flush({ something: 'unexpected' });
  });


  it('should omit query params when fields are undefined', () => {
    const query: VveSearchQuery = {};

    service.search(query).subscribe(res => {
      expect(res).toEqual([]);
    });

    const req = httpMock.expectOne(r => r.method === 'GET' && r.url === `${baseUrl}/search`);
    expect(req.request.params.keys().length).toBe(0);

    req.flush({ alert: 'No vessel visit executions found.' });
  });

});
