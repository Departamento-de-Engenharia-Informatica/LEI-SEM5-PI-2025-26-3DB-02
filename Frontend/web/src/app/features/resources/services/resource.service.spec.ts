import { TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController
} from '@angular/common/http/testing';

import { ResourceService } from './resource.service';
import { ResourceDTO, CreatingResourceDTO } from '../models/resource.dto';

describe('ResourceService', () => {
  let service: ResourceService;
  let httpMock: HttpTestingController;

  const baseUrl = '/api/Resource';

  // “raw” vindo do backend (mistura de campos para testar normalização)
  const rawResource: any = {
    id: { entityID: 'RES-CRANE-001' },
    name: 'STS Crane 1',
    active: true,
    availability: 'Active',          // string backend → ACTIVE
    resourceType: 'STS_Crane',
    setupMinutes: 15,
    setupDescription: 'Warm-up sequence',
    containersPerHour: 35,
    containersPerTrip: null,
    avgSpeedKmPerHour: null,
    unavailStartUtc: '2025-10-29T17:14:00Z',
    unavailEndUtc: '2025-10-29T17:15:00Z',
    unavailReason: 'sick leave',
    qualifications: [
      { id: 'Q-STS-OP', description: 'STS Crane Operator' }
    ],
    dockId: 'Dock-FDR-1'
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule]
    });

    service = TestBed.inject(ResourceService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('list() should GET all resources and normalize them', () => {
    service.list().subscribe(res => {
      expect(res.length).toBe(1);
      const r = res[0];

      // normId + campos principais
      expect(r.id).toBe('RES-CRANE-001');
      expect(r.name).toBe('STS Crane 1');
      expect(r.active).toBeTrue();
      expect(r.resourceType).toBe('STS_Crane');

      // availability: "Active" → "ACTIVE"
      expect(r.availabilityType).toBe('ACTIVE');

      // setupMinutes → setupTime
      expect(r.setupTime).toBe(15);
      expect(r.setupDescription).toBe('Warm-up sequence');

      // capacity a partir dos campos planos
      expect(r.capacity?.containersPerHour).toBe(35);
      expect(r.capacity?.containersPerTrip).toBeNull();
      expect(r.capacity?.avgSpeedKmPerHour).toBeNull();

      // unavailability window construída a partir dos unavail*
      expect(r.unavailabilityWindow).toBeTruthy();
      expect(r.unavailabilityWindow!.length).toBe(1);
      const w = r.unavailabilityWindow![0];
      expect(w.start).toBe('2025-10-29T17:14:00Z');
      expect(w.end).toBe('2025-10-29T17:15:00Z');
      expect(w.reason).toBe('sick leave');
      expect(w.kind).toBe('Other'); // default do service

      // qualifications normalizadas
      expect(r.qualifications).toBeTruthy();
      expect(r.qualifications!.length).toBe(1);
      expect(r.qualifications![0].id).toBe('Q-STS-OP');
      expect(r.qualifications![0].description).toBe('STS Crane Operator');

      // dockId passado tal-como-veio
      expect(r.dockId).toBe('Dock-FDR-1');
    });

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('GET');
    req.flush([rawResource]);
  });

  it('getById() should GET a single resource by ID', () => {
    const id = 'RES-CRANE-001';

    service.getById(id).subscribe(r => {
      expect(r.id).toBe('RES-CRANE-001');
      expect(r.name).toBe('STS Crane 1');
    });

    const req = httpMock.expectOne(`${baseUrl}/${encodeURIComponent(id)}`);
    expect(req.request.method).toBe('GET');
    req.flush(rawResource);
  });

  it('search() should GET with params and fallback to /search on 404', () => {
    const opts = { name: 'Crane', active: true, qualificationId: 'Q-STS-OP' };

    service.search(opts).subscribe(res => {
      expect(res.length).toBe(1);
      expect(res[0].name).toBe('STS Crane 1');
    });

    // 1ª chamada: /api/Resource?...
    const req1 = httpMock.expectOne(
      r => r.method === 'GET' && r.url === baseUrl
    );
    expect(req1.request.params.get('name')).toBe('Crane');
    expect(req1.request.params.get('active')).toBe('true');
    expect(req1.request.params.get('qualificationId')).toBe('Q-STS-OP');

    // Simula 404 para acionar fallback
    req1.flush(null, { status: 404, statusText: 'Not Found' });

    // 2ª chamada: /api/Resource/search?...
    const req2 = httpMock.expectOne(
      r => r.method === 'GET' && r.url === `${baseUrl}/search`
    );
    expect(req2.request.params.get('name')).toBe('Crane');
    expect(req2.request.params.get('active')).toBe('true');
    expect(req2.request.params.get('qualificationId')).toBe('Q-STS-OP');
    req2.flush([rawResource]);
  });

  it('create() should POST a CreatingResourceDTO', () => {
    const body: CreatingResourceDTO = {
      name: 'New Crane',
      resourceType: 'STS_Crane',
      availability: 'Active',
      setupMinutes: 10
    };

    service.create(body).subscribe(res => {
      expect(res.name).toBe('STS Crane 1'); // mapeado do mock
    });

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);

    req.flush(rawResource);
  });

  it('edit() should PUT and normalize response', () => {
    const id = 'RES-CRANE-001';
    const body: ResourceDTO = {
      id,
      name: 'Updated Crane',
      active: true,
      availabilityType: 'ACTIVE',
      resourceType: 'STS_Crane',
      setupTime: 20,
      setupDescription: 'Updated',
      capacity: { containersPerHour: 40, containersPerTrip: null, avgSpeedKmPerHour: null },
      unavailabilityWindow: null,
      qualifications: [],
      dockId: 'Dock-FDR-1'
    };

    service.edit(id, body).subscribe(res => {
      // continua a vir normalizado
      expect(res.id).toBe('RES-CRANE-001');
      expect(res.name).toBe('STS Crane 1');
    });

    const req = httpMock.expectOne(`${baseUrl}/${encodeURIComponent(id)}`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(body);
    req.flush(rawResource);
  });

  it('delete() should DELETE and return null', () => {
    const id = 'RES-CRANE-001';

    service.delete(id).subscribe(res => {
      expect(res).toBeNull();
    });

    const req = httpMock.expectOne(`${baseUrl}/${encodeURIComponent(id)}`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
  });

  it('setAvailability() should PATCH availability endpoint', () => {
    const id = 'RES-CRANE-001';
    const dto = { availabilityType: 'INACTIVE' as const, window: null };

    service.setAvailability(id, dto).subscribe(res => {
      expect(res.availabilityType).toBe('ACTIVE'); // do mock, normalizado
    });

    const req = httpMock.expectOne(
      `${baseUrl}/${encodeURIComponent(id)}/availability`
    );
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual(dto);
    req.flush(rawResource);
  });

  it('addQualification() should POST to qualifications endpoint', () => {
    const id = 'RES-CRANE-001';
    const qualId = 'Q-STS-OP';

    service.addQualification(id, qualId).subscribe(res => {
      expect(res.id).toBe('RES-CRANE-001');
    });

    const req = httpMock.expectOne(
      `${baseUrl}/${encodeURIComponent(id)}/qualifications/${encodeURIComponent(qualId)}`
    );
    expect(req.request.method).toBe('POST');
    req.flush(rawResource);
  });

  it('removeQualification() should DELETE from qualifications endpoint', () => {
    const id = 'RES-CRANE-001';
    const qualId = 'Q-STS-OP';

    service.removeQualification(id, qualId).subscribe(res => {
      expect(res.id).toBe('RES-CRANE-001');
    });

    const req = httpMock.expectOne(
      `${baseUrl}/${encodeURIComponent(id)}/qualifications/${encodeURIComponent(qualId)}`
    );
    expect(req.request.method).toBe('DELETE');
    req.flush(rawResource);
  });

  it('addDock() should POST to dock endpoint', () => {
    const id = 'RES-CRANE-001';
    const dockId = 'Dock-FDR-1';

    service.addDock(id, dockId).subscribe(res => {
      expect(res.dockId).toBe('Dock-FDR-1');
    });

    const req = httpMock.expectOne(
      `${baseUrl}/${encodeURIComponent(id)}/dock/${encodeURIComponent(dockId)}`
    );
    expect(req.request.method).toBe('POST');
    req.flush(rawResource);
  });

  it('removeDock() should DELETE dock endpoint', () => {
    const id = 'RES-CRANE-001';

    service.removeDock(id).subscribe(res => {
      expect(res.dockId).toBe('Dock-FDR-1');
    });

    const req = httpMock.expectOne(
      `${baseUrl}/${encodeURIComponent(id)}/dock`
    );
    expect(req.request.method).toBe('DELETE');
    req.flush(rawResource);
  });
});
