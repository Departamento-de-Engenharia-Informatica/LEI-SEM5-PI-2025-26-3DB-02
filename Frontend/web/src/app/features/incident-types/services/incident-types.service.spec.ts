// src/app/features/incident-types/services/incident-types.service.spec.ts
import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';

import { IncidentTypesService } from './incident-types.service';
import { environment } from '../../../../environments/environment';
import { IncidentTypeDto } from '../models/incident-type.dto';

type ApiMessage = { message: string };

describe('IncidentTypesService', () => {
  let service: IncidentTypesService;
  let httpMock: HttpTestingController;

  const baseUrl = `${environment.oemApiBaseUrl}/api/oem/incident-types`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [IncidentTypesService],
    });

    service = TestBed.inject(IncidentTypesService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should GET all incident types', () => {
    const mockData: IncidentTypeDto[] = [
      { id: 'T-INC0001', name: 'Safety', description: 'Safety incidents', severity: 'MAJOR' }
    ];

    service.list().subscribe((res: IncidentTypeDto[] | ApiMessage) => {
      expect(Array.isArray(res)).toBeTrue();
      if (Array.isArray(res)) {
        expect(res).toEqual(mockData);
      }
    });

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('GET');
    req.flush(mockData);
  });

  it('should handle GET list message response', () => {
    const msg: ApiMessage = { message: 'No incident types found.' };

    service.list().subscribe((res: IncidentTypeDto[] | ApiMessage) => {
      expect(Array.isArray(res)).toBeFalse();
      if (!Array.isArray(res)) {
        expect(res.message).toBe(msg.message);
      }
    });

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('GET');
    req.flush(msg);
  });

  it('should POST to create an incident type', () => {
    const dto: any = {
      id: 'T-INC9999',
      name: 'Weather',
      description: 'Weather incidents',
      severity: 'MINOR'
    };

    // se o teu service usar create(dto)
    (service as any).create(dto).subscribe((res: any) => {
      expect(res).toEqual(dto);
    });

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(dto);
    req.flush(dto);
  });

  it('should PUT to update an incident type', () => {
    const id = 'T-INC0001';
    const dto: any = {
      id,
      name: 'Safety',
      description: 'Updated',
      severity: 'MAJOR'
    };

    // se o teu service usar update(id, dto)
    (service as any).update(id, dto).subscribe((res: any) => {
      expect(res).toEqual(dto);
    });

    const req = httpMock.expectOne(`${baseUrl}/${encodeURIComponent(id)}`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(dto);
    req.flush(dto);
  });

  it('should DELETE an incident type', () => {
    const id = 'T-INC0001';

    // no teu service pode ser delete(id): Observable<void>
    (service as any).delete(id).subscribe((res: any) => {
      expect(res === undefined || res === null || typeof res === 'object').toBeTrue();
    });

    const req = httpMock.expectOne(`${baseUrl}/${encodeURIComponent(id)}`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
  });
});
