import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';

import { VesselVisitExecutionService } from './vessel-visit-execution.service';
import { environment } from '../../../../environments/environment';

describe('VesselVisitExecutionService', () => {
  let service: VesselVisitExecutionService;
  let httpMock: HttpTestingController;

  const base = `${environment.oemApiBaseUrl}/api/oem/vves`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [VesselVisitExecutionService],
    });

    service = TestBed.inject(VesselVisitExecutionService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should POST to create a VVE (and normalize response)', () => {
    const body = {
      vvnId: 'VVN-1',
      vesselId: 'VES-1',
      actualArrivalTime: '2025-12-25T08:30:00.000Z',
      actualDockId: 'D-1',
      impactsOperations: true
    } as any;

    const apiResp = {
      id: { value: 'VVE-1' },
      vvnId: 'VVN-1',
      vesselId: 'VES-1',
      actualArrivalTime: '2025-12-25T08:30:00.000Z',
      actualBerthTime: null,
      actualUnberthTime: null,
      actualDepartureTime: null,
      actualDockId: 'D-1',
      status: 'IN_PROGRESS',
      impactsOperations: true
    } as any;

    service.create(body).subscribe(res => {
      expect(res.id).toBe('VVE-1');
      expect(res.vvnId).toBe('VVN-1');
      expect(res.vesselId).toBe('VES-1');
      expect(res.actualArrivalTime).toBe('2025-12-25T08:30:00.000Z');
      expect(res.actualDockId).toBe('D-1');
      expect(res.status).toBe('in_progress');
      expect(res.impactsOperations).toBeTrue();
    });

    const req = httpMock.expectOne(`${base}/create`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush(apiResp);
  });

  it('should GET all VVEs (and normalize each item)', () => {
    const apiResp = [
      { id: { entityID: 'VVE-1' }, vvnId: 'VVN-1', vesselId: 'VES-1', status: 'IN_PROGRESS', impactsOperations: false },
      { id: { asString: 'VVE-2' }, vvnId: 'VVN-2', vesselId: 'VES-2', status: 'IN_PROGRESS', impactsOperations: true },
    ] as any;

    service.listAll().subscribe(res => {
      expect(res.length).toBe(2);

      expect(res[0].id).toBe('VVE-1');
      expect(res[0].vvnId).toBe('VVN-1');
      expect(res[0].vesselId).toBe('VES-1');
      expect(res[0].status).toBe('in_progress');
      expect(res[0].impactsOperations).toBeFalse();

      expect(res[1].id).toBe('VVE-2');
      expect(res[1].vvnId).toBe('VVN-2');
      expect(res[1].vesselId).toBe('VES-2');
      expect(res[1].status).toBe('in_progress');
      expect(res[1].impactsOperations).toBeTrue();
    });

    const req = httpMock.expectOne(base);
    expect(req.request.method).toBe('GET');
    req.flush(apiResp);
  });

  it('should PATCH to complete a VVE (and normalize response)', () => {
    const id = 'VVE-1';
    const body = {
      actualBerthTime: '2025-12-25T09:00:00.000Z',
      actualUnberthTime: '2025-12-25T10:30:00.000Z',
      actualDepartureTime: '2025-12-25T11:00:00.000Z'
    } as any;

    const apiResp = {
      id: 'VVE-1',
      vvnId: 'VVN-1',
      vesselId: 'VES-1',
      actualArrivalTime: '2025-12-25T08:30:00.000Z',
      actualBerthTime: '2025-12-25T09:00:00.000Z',
      actualUnberthTime: '2025-12-25T10:30:00.000Z',
      actualDepartureTime: '2025-12-25T11:00:00.000Z',
      actualDockId: 'D-1',
      status: 'COMPLETED',
      impactsOperations: false
    } as any;

    service.complete(id, body).subscribe(res => {
      expect(res.id).toBe('VVE-1');
      expect(res.status).toBe('completed');
      expect(res.actualBerthTime).toBe('2025-12-25T09:00:00.000Z');
      expect(res.actualUnberthTime).toBe('2025-12-25T10:30:00.000Z');
      expect(res.actualDepartureTime).toBe('2025-12-25T11:00:00.000Z');
    });

    const req = httpMock.expectOne(`${base}/${encodeURIComponent(id)}/complete`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual(body);
    req.flush(apiResp);
  });

  it('should GET search with query params and map results', () => {
    const q = {
      from: '2025-12-25T00:00:00.000Z',
      to: '2025-12-26T00:00:00.000Z',
      vesselId: 'VES-1',
      status: 'IN_PROGRESS'
    } as any;

    const apiResp = [
      { id: 'VVE-1', vvnId: 'VVN-1', vesselId: 'VES-1', status: 'IN_PROGRESS', actualDockId: 'D-1' }
    ] as any;

    service.search(q).subscribe(res => {
      expect(res.length).toBe(1);
      expect(res[0].id).toBe('VVE-1');
      expect(res[0].vvnId).toBe('VVN-1');
      expect(res[0].vesselId).toBe('VES-1');
      expect(res[0].status).toBe('in_progress');
      expect(res[0].actualDockId).toBe('D-1');
    });

    const req = httpMock.expectOne(r => {
      if (r.method !== 'GET') return false;
      if (r.url !== `${base}/search`) return false;

      const p = r.params;
      return (
        p.get('from') === q.from &&
        p.get('to') === q.to &&
        p.get('vesselId') === q.vesselId &&
        p.get('status') === q.status
      );
    });

    expect(req.request.method).toBe('GET');
    req.flush(apiResp);
  });

  it('should GET search and return empty list when backend returns alert object', () => {
    const q = { vesselId: 'VES-404' } as any;
    const apiResp = { alert: 'No vessel visit executions found.' } as any;

    service.search(q).subscribe(res => {
      expect(res).toEqual([]);
    });

    const req = httpMock.expectOne(r => r.method === 'GET' && r.url === `${base}/search`);
    req.flush(apiResp);
  });

  // US 4.1.9 additions

  it('should PATCH to add executed operation', () => {
    const vveId = 'VVE-1';

    const body = {
      operationPlanId: 'OPL-1',
      plannedOperationId: 'PN-1',
      overrides: {
        dockId: 'Dock-1',
        craneId: 'RES-1',
        staffIds: ['Ana Pereira'],
        startHour: 0,
        endHour: 2
      }
    } as any;

    const apiResp = {
      id: { value: 'VVE-1' },
      vvnId: 'VVN-1',
      vesselId: 'VES-1',
      actualArrivalTime: '2025-12-25T08:30:00.000Z',
      actualBerthTime: null,
      actualUnberthTime: null,
      actualDepartureTime: null,
      actualDockId: 'Dock-1',
      status: 'IN_PROGRESS',
      impactsOperations: true,
      executedOperations: [
        { dockId: 'Dock-1', craneId: 'RES-1', isUnplanned: false }
      ]
    } as any;

    service.addExecutedOperation(vveId, body).subscribe(res => {
      expect(res.id).toBe('VVE-1');
      expect(res.status).toBe('in_progress');
      expect(res.executedOperations).toBeTruthy();
      expect(Array.isArray(res.executedOperations)).toBeTrue();
    });

    const req = httpMock.expectOne(`${base}/${encodeURIComponent(vveId)}/executed-operations`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual(body);
    req.flush(apiResp);
  });

  it('should GET parent operation plan of a VVE', () => {
    const vveId = 'VVE-1';

    const apiResp = {
      id: { value: 'OPL-59F57371' },
      props: {
        plans: [
          { id: { value: 'PN-722684' }, props: { vvnId: 'VVN-1' } }
        ]
      }
    } as any;

    service.getParentOperationPlan(vveId).subscribe(res => {
      expect(res).toEqual(apiResp);
      expect(res.id.value).toBe('OPL-59F57371');
      expect(Array.isArray(res.props.plans)).toBeTrue();
    });

    const req = httpMock.expectOne(`${base}/${encodeURIComponent(vveId)}/parent-operation-plan`);
    expect(req.request.method).toBe('GET');
    req.flush(apiResp);
  });
});
