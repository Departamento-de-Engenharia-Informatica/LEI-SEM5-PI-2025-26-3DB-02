import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';

import { OperationalStaffService } from './operational-staff.service';
import { OperationalStaffDto } from '../models/operational-staff.dto';
import {RouterTestingModule} from '@angular/router/testing';

describe('OperationalStaffService', () => {
  let service: OperationalStaffService;
  let httpMock: HttpTestingController;

  const baseUrl = '/api/OperationalStaff';

  const mockStaff: OperationalStaffDto = {
    id: '1234567890',
    firstName: 'Alice',
    lastName: 'Silva',
    email: 'alice@example.com',
    phoneNumber: '912345678',
    active: true,
    availability: 'Active',
    qualifications: [{ id: 'q1', description: 'Forklift Operator' }],
    shifts: [],
    unavailabilityWindows: []
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        HttpClientTestingModule,
        RouterTestingModule,
      ],
    });
    service = TestBed.inject(OperationalStaffService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('list() should GET all staff', () => {
    service.list().subscribe(res => {
      expect(res.length).toBe(1);
      expect(res[0].id).toBe(mockStaff.id);
    });

    const req = httpMock.expectOne(baseUrl);
    expect(req.request.method).toBe('GET');
    req.flush([mockStaff]);
  });

  it('getById() should GET a single staff member by ID', () => {
    const id = '1234567890';
    service.getById(id).subscribe(res => {
      expect(res.id).toBe(id);
      expect(res.email).toBe('alice@example.com');
    });

    const req = httpMock.expectOne(`${baseUrl}/${encodeURIComponent(id)}`);
    expect(req.request.method).toBe('GET');
    req.flush(mockStaff);
  });

  it('search() should GET with params and fallback if 404', () => {
    const opts = { name: 'Alice', active: true };
    service.search(opts).subscribe(res => {
      expect(res.length).toBe(1);
      expect(res[0].firstName).toBe('Alice');
    });

    const req1 = httpMock.expectOne(
      r => r.method === 'GET' && r.url === baseUrl
    );
    expect(req1.request.params.get('name')).toBe('Alice');
    expect(req1.request.params.get('active')).toBe('true');

    // Simula fallback (primeira rota não existe)
    req1.flush(null, { status: 404, statusText: 'Not Found' });

    const req2 = httpMock.expectOne(
      r => r.method === 'GET' && r.url === `${baseUrl}/search`
    );
    expect(req2.request.params.get('name')).toBe('Alice');
    expect(req2.request.method).toBe('GET');
    req2.flush([mockStaff]);
  });
});
