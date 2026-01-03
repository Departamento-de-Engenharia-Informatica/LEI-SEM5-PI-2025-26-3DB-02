import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { HttpParams } from '@angular/common/http';

import { IncidentsService } from './incidents.service';
import { environment } from '../../../../environments/environment';

import {
  AttachDetachVveRequest,
  CreateIncidentRequest,
  IncidentDto,
  ResolveIncidentRequest,
  UpdateIncidentRequest
} from '../models/incident.dto';
import { IncidentsSearchQuery } from '../models/incidents-search.dto';

type ApiMessage = { message: string };

describe('IncidentsService', () => {
  let service: IncidentsService;
  let httpMock: HttpTestingController;

  const base = `${environment.oemApiBaseUrl}/api/oem/incidents`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [IncidentsService],
    });

    service = TestBed.inject(IncidentsService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should POST to create an incident', () => {
    const dto: CreateIncidentRequest = {
      id: 'INC-001',
      incidentTypeId: 'T-INC0001',
      startTime: '2025-12-25T08:30:00.000Z',
      endTime: null as any,
      description: 'Worker slipped in yard',
      createdBy: 'user@email.com',
      scope: 'ALL_ONGOING' as any,
      affectedVveIds: [],
      upcomingFrom: null as any,
      upcomingTo: null as any,
      status: 'ACTIVE' as any
    } as any;

    const expected: IncidentDto = { ...dto, durationMinutes: null as any } as any;

    service.create(dto).subscribe(res => expect(res).toEqual(expected));

    const req = httpMock.expectOne(base);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(dto);
    req.flush(expected);
  });

  it('should GET incidents with query params', () => {
    const q: IncidentsSearchQuery = {
      vesselName: 'Ever Summit',
      incidentTypeId: 'T-INC0003',
      severity: 'MAJOR',
      status: 'ACTIVE',
      scope: 'SPECIFIC',
      dateFrom: '2025-12-25T00:00:00.000Z',
      dateTo: '2025-12-26T00:00:00.000Z',
      createdBy: 'user@email.com'
    } as any;

    const mock: IncidentDto[] = [
      {
        id: 'INC-001',
        incidentTypeId: 'T-INC0003',
        startTime: '2025-12-25T10:15:00.000Z',
        endTime: null as any,
        description: 'Crane malfunction',
        createdBy: 'user@email.com',
        scope: 'SPECIFIC' as any,
        affectedVveIds: ['Visit-ULCV-003-EXE-01'],
        status: 'ACTIVE' as any,
        durationMinutes: null as any
      } as any
    ];

    service.list(q).subscribe(res => expect(res).toEqual(mock as any));

    const req = httpMock.expectOne(r => {
      if (r.method !== 'GET') return false;
      if (r.url !== base) return false;

      const p = r.params;

      return (
        p.get('vesselName') === 'Ever Summit' &&
        p.get('incidentTypeId') === 'T-INC0003' &&
        p.get('severity') === 'MAJOR' &&
        p.get('status') === 'ACTIVE' &&
        p.get('scope') === 'SPECIFIC' &&
        p.get('dateFrom') === '2025-12-25T00:00:00.000Z' &&
        p.get('dateTo') === '2025-12-26T00:00:00.000Z' &&
        p.get('createdBy') === 'user@email.com'
      );
    });

    expect(req.request.method).toBe('GET');
    req.flush(mock);
  });

  it('should GET incidents and accept a message payload', () => {
    const q: IncidentsSearchQuery = {} as any;
    const mockMsg: ApiMessage = { message: 'No incidents have been found.' };

    service.list(q).subscribe(res => expect(res).toEqual(mockMsg as any));

    const req = httpMock.expectOne(r => r.method === 'GET' && r.url === base);
    expect(req.request.params instanceof HttpParams).toBeTrue();
    req.flush(mockMsg);
  });

  it('should PUT to update an incident (URL-encoded id)', () => {
    const id = 'INC-001';
    const dto: UpdateIncidentRequest = {
      description: 'Updated description',
      incidentTypeId: 'T-INC0003',
      scope: 'SPECIFIC' as any,
      affectedVveIds: ['Visit-ULCV-003-EXE-01'],
      status: 'ACTIVE' as any
    } as any;

    const mock: IncidentDto = {
      id,
      incidentTypeId: 'T-INC0003',
      startTime: '2025-12-25T08:30:00.000Z',
      endTime: null as any,
      description: 'Updated description',
      createdBy: 'user@email.com',
      scope: 'SPECIFIC' as any,
      affectedVveIds: ['Visit-ULCV-003-EXE-01'],
      status: 'ACTIVE' as any,
      durationMinutes: null as any
    } as any;

    service.update(id, dto).subscribe(res => expect(res).toEqual(mock));

    const req = httpMock.expectOne(`${base}/${encodeURIComponent(id)}`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(dto);
    req.flush(mock);
  });

  it('should PATCH to resolve an incident', () => {
    const id = 'INC-001';
    const dto: ResolveIncidentRequest = { endTime: '2025-12-26T15:30:00.000Z' } as any;

    const mock: IncidentDto = {
      id,
      incidentTypeId: 'T-INC0003',
      startTime: '2025-12-25T08:30:00.000Z',
      endTime: '2025-12-26T15:30:00.000Z',
      description: 'Equipment malfunction detected',
      createdBy: 'user@email.com',
      scope: 'SPECIFIC' as any,
      affectedVveIds: ['Visit-ULCV-003-EXE-01'],
      status: 'RESOLVED' as any,
      durationMinutes: 1860
    } as any;

    service.resolve(id, dto).subscribe(res => expect(res).toEqual(mock));

    const req = httpMock.expectOne(`${base}/${encodeURIComponent(id)}/resolve`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual(dto);
    req.flush(mock);
  });

  it('should PATCH to attach a VVE', () => {
    const id = 'INC-001';
    const dto: AttachDetachVveRequest = { vveId: 'Visit-PMX-002-EXE-02' } as any;

    service.attachVve(id, dto).subscribe(res => expect(res).toEqual({ attached: true }));

    const req = httpMock.expectOne(`${base}/${encodeURIComponent(id)}/attach-vve`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual(dto);
    req.flush({ attached: true });
  });

  it('should PATCH to detach a VVE', () => {
    const id = 'INC-001';
    const dto: AttachDetachVveRequest = { vveId: 'Visit-PMX-002-EXE-02' } as any;

    service.detachVve(id, dto).subscribe(res => expect(res).toEqual({ detached: true }));

    const req = httpMock.expectOne(`${base}/${encodeURIComponent(id)}/detach-vve`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual(dto);
    req.flush({ detached: true });
  });

  it('should DELETE an incident', () => {
    const id = 'INC-001';
    const anySvc = service as any;

    expect(typeof anySvc.delete).toBe('function');

    anySvc.delete(id).subscribe((res: { deleted: boolean }) => {
      expect(res).toEqual({ deleted: true });
    });

    const req = httpMock.expectOne(`${base}/${encodeURIComponent(id)}`);
    expect(req.request.method).toBe('DELETE');
    req.flush({ deleted: true });
  });
});
