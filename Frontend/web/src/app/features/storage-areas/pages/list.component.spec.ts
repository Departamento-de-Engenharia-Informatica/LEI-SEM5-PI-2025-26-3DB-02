import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { StorageAreaListComponent } from './list.component';
import { StorageAreaService } from '../services/storage-area.service';
import { StorageAreaDto, TeuCapacityDto, LocationDto } from '../models/storage-area.dto';

describe('StorageAreaListComponent', () => {
  let component: StorageAreaListComponent;
  let svcSpy: jasmine.SpyObj<StorageAreaService>;

  const mockLocation: LocationDto = {
    terminalName: 'Terminal 1',
    berthCode: 'B1'
  };

  const maxCap100: TeuCapacityDto = { capacity: 100 };
  const maxCap200: TeuCapacityDto = { capacity: 200 };

  const occ10: TeuCapacityDto = { capacity: 10 };
  const occ20: TeuCapacityDto = { capacity: 20 };

  const mockAreaYard: StorageAreaDto = {
    id: 'SA1',
    type: 'Yard',
    maximumCapacity: maxCap100,
    currentOccupancy: occ10,
    location: mockLocation,
    complementaryInformation: 'Yard area',
    docks: []
  };

  const mockAreaWarehouse: StorageAreaDto = {
    id: 'SA2',
    type: 'Warehouse',
    maximumCapacity: maxCap200,
    currentOccupancy: occ20,
    location: mockLocation,
    complementaryInformation: 'Warehouse area',
    docks: []
  };

  beforeEach(async () => {
    svcSpy = jasmine.createSpyObj('StorageAreaService', ['getAll', 'getById']);

    await TestBed.configureTestingModule({
      imports: [StorageAreaListComponent],
      providers: [
        { provide: StorageAreaService, useValue: svcSpy }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(StorageAreaListComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    svcSpy.getAll.and.returnValue(of([]));

    component.ngOnInit();

    expect(component).toBeTruthy();
  });

  it('should load all storage areas on init (success)', () => {
    const mockList: StorageAreaDto[] = [mockAreaYard, mockAreaWarehouse];
    svcSpy.getAll.and.returnValue(of(mockList));

    component.ngOnInit();

    expect(svcSpy.getAll).toHaveBeenCalled();
    expect(component.storageAreasList).toEqual(mockList);
    expect(component.getLoadingState()).toBeFalse();
    expect(component.getErrorMessage()).toBeNull();
  });

  it('should set errorMessage when loading all storage areas fails', () => {
    svcSpy.getAll.and.returnValue(throwError(() => new Error('fail')));

    component.ngOnInit();

    expect(component.getLoadingState()).toBeFalse();
    expect(component.getErrorMessage()).toBe('Failed to load storage areas.');
  });

  it('loadAllStorageAreas should update list and reset error', () => {
    const mockList: StorageAreaDto[] = [mockAreaYard];
    svcSpy.getAll.and.returnValue(of(mockList));

    component.loadAllStorageAreas();

    expect(svcSpy.getAll).toHaveBeenCalled();
    expect(component.storageAreasList).toEqual(mockList);
    expect(component.isLoading).toBeFalse();
    expect(component.errorMessage).toBeNull();
  });

  it('fetchById should set storageAreaById on success', () => {
    svcSpy.getAll.and.returnValue(of([]));
    component.ngOnInit();

    component.storageAreaId = 'SA1';
    svcSpy.getById.and.returnValue(of(mockAreaYard));

    component.fetchById();

    expect(svcSpy.getById).toHaveBeenCalledWith('SA1');
    expect(component.storageAreaById).toEqual(mockAreaYard);
    expect(component.loadingId).toBeFalse();
    expect(component.errorId).toBeNull();
  });

  it('fetchById should set errorId on error', () => {
    svcSpy.getAll.and.returnValue(of([]));
    component.ngOnInit();

    component.storageAreaId = 'SA1';
    svcSpy.getById.and.returnValue(
      throwError(() => ({ error: { message: 'Not found' } }))
    );

    component.fetchById();

    expect(component.loadingId).toBeFalse();
    expect(component.errorId).toBe('Not found');
    expect(component.storageAreaById).toBeNull();
  });

  it('fetchById should use default error message if backend has no message', () => {
    svcSpy.getAll.and.returnValue(of([]));
    component.ngOnInit();

    component.storageAreaId = 'SA1';
    svcSpy.getById.and.returnValue(throwError(() => ({})));

    component.fetchById();

    expect(component.errorId).toBe('Failed to fetch by ID');
  });

  it('fetchByType should filter results by type on success', () => {
    const allAreas: StorageAreaDto[] = [mockAreaYard, mockAreaWarehouse];
    svcSpy.getAll.and.returnValue(of(allAreas));

    component.storageAreaType = 'Yard';
    component.fetchByType();

    expect(svcSpy.getAll).toHaveBeenCalled();
    expect(component.storageAreaByType).toEqual([mockAreaYard]);
    expect(component.loadingType).toBeFalse();
    expect(component.errorType).toBeNull();
  });

  it('fetchByType should set errorType on error', () => {
    svcSpy.getAll.and.returnValue(
      throwError(() => ({ error: { message: 'Type error' } }))
    );

    component.storageAreaType = 'Yard';
    component.fetchByType();

    expect(component.loadingType).toBeFalse();
    expect(component.errorType).toBe('Type error');
    expect(component.storageAreaByType).toEqual([]);
  });

  it('fetchByType should use default error message if backend has no message', () => {
    svcSpy.getAll.and.returnValue(throwError(() => ({})));

    component.storageAreaType = 'Warehouse';
    component.fetchByType();

    expect(component.errorType).toBe('Failed to fetch by Type');
  });

  it('getStorageAreas should return storageAreasList', () => {
    svcSpy.getAll.and.returnValue(of([mockAreaWarehouse]));

    component.ngOnInit();

    expect(component.getStorageAreas()).toEqual([mockAreaWarehouse]);
  });

  it('getLoadingState and getErrorMessage should reflect current state', () => {
    svcSpy.getAll.and.returnValue(throwError(() => new Error('fail')));

    component.ngOnInit();

    expect(component.getLoadingState()).toBeFalse();
    expect(component.getErrorMessage()).toBe('Failed to load storage areas.');
  });
});
