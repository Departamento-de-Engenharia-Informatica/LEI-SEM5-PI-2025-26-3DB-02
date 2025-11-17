import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { VesselTypeService } from './vessel-type.service';
import { VesselTypeDto, CreatingVesselTypeDto } from '../models/vessel-type.dto';

describe('VesselTypeService', () => {
  let service: VesselTypeService;
  let httpMock: HttpTestingController;

  const base = '/api/VesselType';

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
    });

    service = TestBed.inject(VesselTypeService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  // ---------------------------------------------------------
  // GET ALL
  // ---------------------------------------------------------
  it('should GET all vessel types', () => {
    const mock: VesselTypeDto[] = [
      {
        id: { firstName: 'New', lastName: 'Panamax' },
        description: 'Test',
        dimension: { length: 1, width: 1, height: 1 },
        maxCapacity: { capacity: 1 }
      }
    ];

    service.getAll().subscribe(res => {
      expect(res).toEqual(mock);
    });

    const req = httpMock.expectOne(base);
    expect(req.request.method).toBe('GET');
    req.flush(mock);
  });

  // ---------------------------------------------------------
  // GET BY ID
  // ---------------------------------------------------------
  it('should GET vessel type by id', () => {
    const mock: VesselTypeDto = {
      id: { firstName: 'New', lastName: 'Panamax' },
      description: 'Test',
      dimension: { length: 1, width: 1, height: 1 },
      maxCapacity: { capacity: 1 }
    };

    service.getById('NewPanamax').subscribe(res => {
      expect(res).toEqual(mock);
    });

    const req = httpMock.expectOne(`${base}/NewPanamax`);
    expect(req.request.method).toBe('GET');
    req.flush(mock);
  });

  // ---------------------------------------------------------
  // GET BY DESCRIPTION
  // ---------------------------------------------------------
  it('should GET vessel type by description', () => {
    const mock: VesselTypeDto = {
      id: { firstName: 'New', lastName: 'Panamax' },
      description: 'Cargo',
      dimension: { length: 1, width: 1, height: 1 },
      maxCapacity: { capacity: 1 }
    };

    service.getByDescription('Cargo').subscribe(res => {
      expect(res).toEqual(mock);
    });

    const req = httpMock.expectOne(`${base}/by-description?description=Cargo`);
    expect(req.request.method).toBe('GET');
    req.flush(mock);
  });

  // ---------------------------------------------------------
  // CREATE
  // ---------------------------------------------------------
  it('should POST a new vessel type', () => {
    const body: CreatingVesselTypeDto = {
      id: { firstName: 'New', lastName: 'Panamax' },
      description: 'Test create',
      dimension: { length: 10, width: 5, height: 3 },
      maxCapacity: { capacity: 100 }
    };

    const mock: VesselTypeDto = { ...body };

    service.create(body).subscribe(res => {
      expect(res).toEqual(mock);
    });

    const req = httpMock.expectOne(base);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush(mock);
  });

  // ---------------------------------------------------------
  // UPDATE
  // ---------------------------------------------------------
  it('should PUT vessel type', () => {
    const dto: VesselTypeDto = {
      id: { firstName: 'New', lastName: 'Panamax' },
      description: 'Updated',
      dimension: { length: 20, width: 10, height: 5 },
      maxCapacity: { capacity: 200 }
    };

    // flattenName(dto.id) => "New Panamax"
    const idForUrl = 'New%20Panamax';

    service.update(dto).subscribe(res => {
      expect(res).toEqual(dto);
    });

    const req = httpMock.expectOne(`${base}/${idForUrl}`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(dto);
    req.flush(dto);
  });

  // ---------------------------------------------------------
  // DELETE
  // ---------------------------------------------------------
  it('should DELETE vessel type', () => {
    const mock: VesselTypeDto = {
      id: { firstName: 'Old', lastName: 'Panamax' },
      description: 'To delete',
      dimension: { length: 1, width: 1, height: 1 },
      maxCapacity: { capacity: 1 }
    };

    service.delete('OldPanamax').subscribe(res => {
      expect(res).toEqual(mock);
    });

    const req = httpMock.expectOne(`${base}/OldPanamax`);
    expect(req.request.method).toBe('DELETE');
    req.flush(mock);
  });
});
