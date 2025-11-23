import { TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController
} from '@angular/common/http/testing';

import { VesselService } from './vessel.service';
import { VesselDto, CreatingVesselDto } from '../models/vessel.dto';
import { VesselTypeDto, NameDto, wrapName } from '../../vessel-types/models/vessel-type.dto';

describe('VesselService', () => {
  let service: VesselService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [VesselService],
    });

    service = TestBed.inject(VesselService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  // -------------------------------------------------------
  // BASIC CREATION
  // -------------------------------------------------------
  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  // -------------------------------------------------------
  // GET ALL
  // -------------------------------------------------------
  it('should GET all vessels', () => {
    const mockVessels: VesselDto[] = [
      {
        id: { number: 1234567, entityID: '1234567' },
        name: { firstName: 'Everest', lastName: '' },
        description: 'Test vessel Everest',
        operator: { firstName: 'Maersk', lastName: '' },
        vesselType: {
          id: { firstName: 'Container', lastName: 'Ship' },
          description: 'Container ship',
          dimension: { length: 100, width: 20, height: 30 },
          maxCapacity: { capacity: 2000 }
        },
        priority: 'Normal',
        ownerId: 'OWNER-1'
      }
    ];

    service.getAll().subscribe(res => {
      expect(res).toEqual(mockVessels);
    });

    const req = httpMock.expectOne('/api/Vessel');
    expect(req.request.method).toBe('GET');
    req.flush(mockVessels);
  });

  // -------------------------------------------------------
  // GET BY ID
  // -------------------------------------------------------
  it('should GET vessel by IMO code', () => {
    const mockVessel: VesselDto = {
      id: { number: 7654321, entityID: '7654321' },
      name: { firstName: 'Titan', lastName: '' },
      description: 'Test vessel Titan',
      operator: { firstName: 'MSC', lastName: '' },
      vesselType: {
        id: { firstName: 'Bulk', lastName: 'Carrier' },
        description: 'Bulk carrier',
        dimension: { length: 200, width: 30, height: 40 },
        maxCapacity: { capacity: 5000 }
      },
      priority: 'High',
      ownerId: 'OWNER-2'
    };

    service.getById(7654321).subscribe(res => {
      expect(res).toEqual(mockVessel);
    });

    const req = httpMock.expectOne('/api/Vessel/7654321');
    expect(req.request.method).toBe('GET');
    req.flush(mockVessel);
  });

  // -------------------------------------------------------
  // GET BY NAME
  // -------------------------------------------------------
  it('should GET vessel by name', () => {
    const mockVessel: VesselDto = {
      id: { number: 1, entityID: '0000001' },
      name: { firstName: 'Aurora', lastName: '' },
      description: 'Aurora vessel',
      operator: wrapName('Operator A'),
      vesselType: {
        id: { firstName: 'Container', lastName: 'Ship' },
        description: 'Container ship',
        dimension: { length: 100, width: 20, height: 30 },
        maxCapacity: { capacity: 2000 }
      },
      priority: 'Normal',
      ownerId: 'OWNER-3'
    };

    service.getByName('Aurora').subscribe(res => {
      expect(res).toEqual(mockVessel);
    });

    const req = httpMock.expectOne('/api/Vessel/name/Aurora');
    expect(req.request.method).toBe('GET');
    req.flush(mockVessel);
  });

  it('should URL-encode name on GET by name', () => {
    const encodedName = encodeURIComponent('Big Ship');

    const mockVessel: VesselDto = {
      id: { number: 2, entityID: '0000002' },
      name: wrapName('Big Ship'),
      description: 'Big Ship vessel',
      operator: wrapName('Operator B'),
      vesselType: {
        id: { firstName: 'Container', lastName: 'Ship' },
        description: 'Container ship',
        dimension: { length: 120, width: 22, height: 35 },
        maxCapacity: { capacity: 2500 }
      },
      priority: 'Normal',
      ownerId: 'OWNER-4'
    };

    service.getByName('Big Ship').subscribe(res => {
      expect(res).toEqual(mockVessel);
    });

    const req = httpMock.expectOne(`/api/Vessel/name/${encodedName}`);
    expect(req.request.method).toBe('GET');
    req.flush(mockVessel);
  });

  // -------------------------------------------------------
  // GET BY OPERATOR
  // -------------------------------------------------------
  it('should GET vessel by operator', () => {
    const encoded = encodeURIComponent('Ocean Co.');

    const mockVessel: VesselDto = {
      id: { number: 3, entityID: '0000003' },
      name: { firstName: 'Storm', lastName: '' },
      description: 'Storm vessel',
      operator: wrapName('Ocean Co.'),
      vesselType: {
        id: { firstName: 'Bulk', lastName: 'Carrier' },
        description: 'Bulk carrier',
        dimension: { length: 150, width: 25, height: 30 },
        maxCapacity: { capacity: 3000 }
      },
      priority: 'Low',
      ownerId: 'OWNER-5'
    };

    service.getByOperator('Ocean Co.').subscribe(res => {
      expect(res).toEqual(mockVessel);
    });

    const req = httpMock.expectOne(`/api/Vessel/operator/${encoded}`);
    expect(req.request.method).toBe('GET');
    req.flush(mockVessel);
  });

  // -------------------------------------------------------
  // GET BY VESSEL TYPE
  // -------------------------------------------------------
  it('should GET vessels by vessel type', () => {
    const type: VesselTypeDto = {
      id: { firstName: 'Container', lastName: 'Ship' },
      description: 'Container ship',
      dimension: { length: 200, width: 30, height: 50 },
      maxCapacity: { capacity: 10000 }
    };

    const mockList: VesselDto[] = [
      {
        id: { number: 4, entityID: '0000004' },
        name: wrapName('Carrier Alpha'),
        description: 'Carrier Alpha vessel',
        operator: wrapName('Operator C'),
        vesselType: type,
        priority: 'Normal',
        ownerId: 'OWNER-6'
      }
    ];

    const expectedUrl = `/api/Vessel/vesselType/Container Ship`;

    service.getByVesselType(type).subscribe(res => {
      expect(res).toEqual(mockList);
    });

    const req = httpMock.expectOne(expectedUrl);
    expect(req.request.method).toBe('GET');
    req.flush(mockList);
  });

  // -------------------------------------------------------
  // GET OWNER
  // -------------------------------------------------------
  it('should GET owner of a vessel', () => {
    const mockOwner = { name: 'Global Shipping Co.' };

    service.getOwner(1234).subscribe(res => {
      expect(res).toEqual(mockOwner);
    });

    const req = httpMock.expectOne('/api/Vessel/1234/owner');
    expect(req.request.method).toBe('GET');
    req.flush(mockOwner);
  });

  // -------------------------------------------------------
  // CREATE
  // -------------------------------------------------------
  it('should POST to create a vessel', () => {
    const vesselType: VesselTypeDto = {
      id: { firstName: 'Container', lastName: 'Ship' },
      description: 'Container ship',
      dimension: { length: 100, width: 20, height: 30 },
      maxCapacity: { capacity: 3000 }
    };

    const dto: CreatingVesselDto = {
      id: { number: 9001, entityID: '009001' },
      name: wrapName('New Vessel'),
      description: 'Brand new vessel',
      vesselType,
      priority: 'Normal',
      operator: { firstName: 'PortCo', lastName: '' },
      ownerId: 'OWNER-NEW'
    };

    service.create(dto as any).subscribe(res => {
      expect(res).toEqual(dto as any);
    });

    const req = httpMock.expectOne('/api/Vessel');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(dto);
    req.flush(dto);
  });

  // -------------------------------------------------------
  // UPDATE
  // -------------------------------------------------------
  it('should PUT to update a vessel', () => {
    const dto: VesselDto = {
      id: { number: 4000, entityID: '004000' },
      name: wrapName('Updated Vessel'),
      description: 'Updated vessel description',
      operator: wrapName('Updated Operator'),
      vesselType: {
        id: { firstName: 'Bulk', lastName: 'Carrier' },
        description: 'Bulk carrier',
        dimension: { length: 80, width: 20, height: 25 },
        maxCapacity: { capacity: 1500 }
      },
      priority: 'High',
      ownerId: 'OWNER-UPDATED'
    };

    service.update(dto).subscribe(res => {
      expect(res).toEqual(dto);
    });

    const req = httpMock.expectOne('/api/Vessel/4000');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(dto);
    req.flush(dto);
  });

  // -------------------------------------------------------
  // DELETE
  // -------------------------------------------------------
  it('should DELETE a vessel', () => {
    const mockResp: VesselDto = {
      id: { number: 5000, entityID: '005000' },
      name: wrapName('Deleted Vessel'),
      description: 'Deleted vessel',
      operator: wrapName('Operator D'),
      vesselType: {
        id: { firstName: 'Container', lastName: 'Ship' },
        description: 'Container ship',
        dimension: { length: 110, width: 21, height: 32 },
        maxCapacity: { capacity: 3200 }
      },
      priority: 'Low',
      ownerId: 'OWNER-DEL'
    };

    service.delete(5000).subscribe(res => {
      expect(res).toEqual(mockResp);
    });

    const req = httpMock.expectOne('/api/Vessel/5000');
    expect(req.request.method).toBe('DELETE');
    req.flush(mockResp);
  });
});
