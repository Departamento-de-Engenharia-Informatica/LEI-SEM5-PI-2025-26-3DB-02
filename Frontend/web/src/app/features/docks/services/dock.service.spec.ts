import {TestBed} from '@angular/core/testing';
import {HttpClientTestingModule, HttpTestingController} from '@angular/common/http/testing';
import {DockService} from './dock.service';
import {CreatingDockDto, DockDto, AvailabilityType} from '../models/dock.dto';

describe('DockService', () => {
  let service: DockService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [DockService],
    });

    service = TestBed.inject(DockService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should GET all docks', () => {
    const mockDocks: DockDto[] = [
      {
        id: '1',
        name: {
          firstName: 'New',
          lastName: 'Dock 1',
        },
        lengthM: 100,
        depthM: 10,
        maxDraftM: 5,
        location: {terminalName: 'Terminal 1', berthCode: 'B1'},
        availability: "Active",
        resources: [],
        allowedVesselTypes: [],
      },
    ];

    service.listAll().subscribe(res => {
      expect(res).toEqual(mockDocks);
    });

    const req = httpMock.expectOne('/api/dock');
    expect(req.request.method).toBe('GET');
    req.flush(mockDocks);
  });

  it('should GET dock by ID', () => {
    const mockDock: DockDto = {
      id: '2',
      name: {
        firstName: 'New',
        lastName: 'Dock 2',
      },
      lengthM: 150,
      depthM: 15,
      maxDraftM: 8,
      location: {terminalName: 'Terminal 2', berthCode: 'B2'},
      availability: "Unavailable",
      resources: [],
      allowedVesselTypes: [],
    };

    service.getById('2').subscribe(res => {
      expect(res).toEqual(mockDock);
    });

    const req = httpMock.expectOne('/api/dock/2');
    expect(req.request.method).toBe('GET');
    req.flush(mockDock);
  });

  it('should POST to create a new dock', () => {
    const dto: CreatingDockDto = {
      id: '3',
      name: {
        firstName: 'New',
        lastName: 'Dock',
      },
      lengthM: 200,
      depthM: 20,
      maxDraftM: 10,
      location: {terminalName: 'Terminal 3', berthCode: 'B3'},
      availability: "Active",
      resources: [],
      allowedVesselTypes: [],
    };

    const mockResponse: DockDto = {
      id: '3',
      name: {
        firstName: 'New',
        lastName: 'Dock',
      },
      lengthM: 200,
      depthM: 20,
      maxDraftM: 10,
      location: {terminalName: 'Terminal 3', berthCode: 'B3'},
      availability: "Active",
      resources: [],
      allowedVesselTypes: [],
    };

    service.create(dto).subscribe(res => {
      expect(res).toEqual(mockResponse);
    });

    const req = httpMock.expectOne('/api/dock');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(dto);
    req.flush(mockResponse);
  });

  it('should PUT to update a dock', () => {
    const dto: DockDto = {
      id: '2',
      name: {
        firstName: 'Updated',
        lastName: 'Dock 2',
      },
      lengthM: 150,
      depthM: 15,
      maxDraftM: 8,
      location: {terminalName: 'Terminal 2', berthCode: 'B2'},
      availability: "Active",
      resources: [],
      allowedVesselTypes: [],
    };

    service.update('2', dto).subscribe(res => {
      expect(res).toEqual(dto);
    });

    const req = httpMock.expectOne('/api/dock/2');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(dto);
    req.flush(dto);
  });

  it('should DELETE a dock', () => {
    const mockResponse = {};

    service.delete('3').subscribe(res => {
      // @ts-ignore
      return expect(res).toEqual(mockResponse);
    });

    const req = httpMock.expectOne('/api/dock/3');
    expect(req.request.method).toBe('DELETE');
    req.flush(mockResponse);
  });

  it('should GET docks by location', () => {
    const mockDocks: DockDto[] = [
      {
        id: '1',
        name: {
          firstName: 'Updated',
          lastName: 'Dock 1',
        },
        lengthM: 100,
        depthM: 10,
        maxDraftM: 5,
        location: {terminalName: 'Terminal 1', berthCode: 'B1'},
        availability: "Active",
        resources: [],
        allowedVesselTypes: [],
      },
    ];

    service.getByLocation('Terminal 1', 'B1').subscribe(res => {
      expect(res).toEqual(mockDocks);
    });

    const req = httpMock.expectOne('/api/dock/by-location?terminal=Terminal%201&berth=B1');
    expect(req.request.method).toBe('GET');
    req.flush(mockDocks);
  });
});
