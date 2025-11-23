// storage-area.service.spec.ts
import { TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController
} from '@angular/common/http/testing';
import { StorageAreaService } from './storage-area.service';
import {
  StorageAreaDto,
  CreatingStorageAreaDto
} from '../models/storage-area.dto';

describe('StorageAreaService', () => {
  let service: StorageAreaService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [StorageAreaService],
    });

    service = TestBed.inject(StorageAreaService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should GET all storage areas', () => {
    const mockAreas: StorageAreaDto[] = [
      {
        id: 'SA1',
        name: 'Storage Area 1',
        type: 'Warehouse',
        capacity: 100,
        docks: []
      } as unknown as StorageAreaDto,
    ];

    service.getAll().subscribe(res => {
      expect(res).toEqual(mockAreas);
    });

    const req = httpMock.expectOne('/api/StorageArea');
    expect(req.request.method).toBe('GET');
    req.flush(mockAreas);
  });

  it('should GET storage area by ID', () => {
    const mockArea: StorageAreaDto = {
      id: 'SA2',
      name: 'Storage Area 2',
      type: 'Yard',
      capacity: 200,
      docks: []
    } as unknown as StorageAreaDto;

    service.getById('SA2').subscribe(res => {
      expect(res).toEqual(mockArea);
    });

    const req = httpMock.expectOne('/api/StorageArea/SA2');
    expect(req.request.method).toBe('GET');
    req.flush(mockArea);
  });

  it('should POST to create a new storage area', () => {
    const dto: CreatingStorageAreaDto = {
      id: 'SA3',
      name: 'New Storage Area',
      type: 'Warehouse',
      capacity: 300,
      docks: []
    } as unknown as CreatingStorageAreaDto;

    const mockResponse: StorageAreaDto = {
      id: 'SA3',
      name: 'New Storage Area',
      type: 'Warehouse',
      capacity: 300,
      docks: []
    } as unknown as StorageAreaDto;

    service.create(dto).subscribe(res => {
      expect(res).toEqual(mockResponse);
    });

    const req = httpMock.expectOne('/api/StorageArea');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(dto);
    req.flush(mockResponse);
  });

  it('should PUT to update a storage area', () => {
    const dto: StorageAreaDto = {
      id: 'SA2',
      name: 'Updated Storage Area 2',
      type: 'Yard',
      capacity: 250,
      docks: []
    } as unknown as StorageAreaDto;

    service.update('SA2', dto).subscribe(res => {
      expect(res).toEqual(dto);
    });

    const req = httpMock.expectOne('/api/StorageArea/SA2');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(dto);
    req.flush(dto);
  });

  it('should DELETE a storage area', () => {
    const mockResponse: StorageAreaDto = {
      id: 'SA4',
      name: 'Deleted Area',
      type: 'Warehouse',
      capacity: 0,
      docks: []
    } as unknown as StorageAreaDto;

    service.delete('SA4').subscribe(res => {
      expect(res).toEqual(mockResponse);
    });

    const req = httpMock.expectOne('/api/StorageArea/SA4');
    expect(req.request.method).toBe('DELETE');
    req.flush(mockResponse);
  });
});
