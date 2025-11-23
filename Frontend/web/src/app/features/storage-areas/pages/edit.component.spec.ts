import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { StorageAreaEditComponent } from './edit.component';
import { StorageAreaService } from '../services/storage-area.service';
import { DockService } from '../../docks/services/dock.service';
import { Router } from '@angular/router';
import { StorageAreaDto, TeuCapacityDto, LocationDto, DockDto } from '../models/storage-area.dto';

describe('StorageAreaEditComponent', () => {
  let component: StorageAreaEditComponent;
  let storageSvcSpy: jasmine.SpyObj<StorageAreaService>;
  let dockSvcSpy: jasmine.SpyObj<DockService>;
  let routerSpy: jasmine.SpyObj<Router>;

  const mockLocation: LocationDto = {
    terminalName: 'T1',
    berthCode: 'B1',
  };

  const mockMaxCap: TeuCapacityDto = { capacity: 100 };
  const mockCurCap: TeuCapacityDto = { capacity: 20 };

  const mockDock1: DockDto = {
    id: 'D1',
    name: { firstName: 'Dock', lastName: 'One' },
    lengthM: 200,
    depthM: 10,
    maxDraftM: 8,
    location: { terminalName: 'T1', berthCode: 'B1' },
    availability: 'Active',
    // @ts-ignore
    unavailability: null,
    resources: [],
    allowedVesselTypes: [],
  };

  const mockDock2: DockDto = {
    id: 'D2',
    name: { firstName: 'Dock', lastName: 'Two' },
    lengthM: 250,
    depthM: 12,
    maxDraftM: 9,
    location: { terminalName: 'T2', berthCode: 'B2' },
    availability: 'Active',
    // @ts-ignore
    unavailability: null,
    resources: [],
    allowedVesselTypes: [],
  };

  const mockStorageArea: StorageAreaDto = {
    id: 'A1',
    type: 'Yard',
    maximumCapacity: mockMaxCap,
    currentOccupancy: mockCurCap,
    location: mockLocation,
    complementaryInformation: 'Some info',
    docks: [mockDock1],
  };

  beforeEach(async () => {
    storageSvcSpy = jasmine.createSpyObj('StorageAreaService', [
      'getAll',
      'update',
    ]);

    dockSvcSpy = jasmine.createSpyObj('DockService', [
      'listAll',
      'getById',
    ]);

    routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [StorageAreaEditComponent],
      providers: [
        { provide: StorageAreaService, useValue: storageSvcSpy },
        { provide: DockService, useValue: dockSvcSpy },
        { provide: Router, useValue: routerSpy },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(StorageAreaEditComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    storageSvcSpy.getAll.and.returnValue(of([]));
    dockSvcSpy.listAll.and.returnValue(of([]));

    component.ngOnInit();

    expect(component).toBeTruthy();
  });

  it('should load storage areas and docks on init', () => {
    storageSvcSpy.getAll.and.returnValue(of([mockStorageArea]));
    dockSvcSpy.listAll.and.returnValue(of([mockDock1, mockDock2]));

    component.ngOnInit();

    expect(storageSvcSpy.getAll).toHaveBeenCalled();
    expect(dockSvcSpy.listAll).toHaveBeenCalled();
    expect(component.storageAreas).toEqual([mockStorageArea]);
    expect(component.docks).toEqual([mockDock1, mockDock2]);
    expect(component.errorMessage).toBeNull();
  });

  it('should set errorMessage when loading storage areas fails', () => {
    storageSvcSpy.getAll.and.returnValue(throwError(() => new Error('fail')));
    dockSvcSpy.listAll.and.returnValue(of([]));

    component.ngOnInit();

    expect(component.errorMessage).toBe('Failed to load storage areas.');
  });

  it('should set errorMessage when loading docks fails', () => {
    storageSvcSpy.getAll.and.returnValue(of([mockStorageArea]));
    dockSvcSpy.listAll.and.returnValue(throwError(() => new Error('fail')));

    component.ngOnInit();

    expect(component.errorMessage).toBe('Failed to load docks.');
  });

  it('selectStorageArea should set selectedStorageArea and patch the form', () => {
    storageSvcSpy.getAll.and.returnValue(of([mockStorageArea]));
    dockSvcSpy.listAll.and.returnValue(of([mockDock1, mockDock2]));

    component.ngOnInit();

    component.selectStorageArea(mockStorageArea);

    expect(component.selectedStorageArea).toEqual(mockStorageArea);
    expect(component.form.get('id')?.value).toBe('A1');
    expect(component.form.get('type')?.value).toBe('Yard');
    expect(component.form.get('maximumCapacity.capacity')?.value).toBe(100);
    expect(component.form.get('currentOccupancy.capacity')?.value).toBe(20);
    expect(component.form.get('location')?.value).toBe('T1');
    expect(component.form.get('berthCode')?.value).toBe('B1');
  });

  it('saveStorageArea should show error if form is invalid', () => {
    storageSvcSpy.getAll.and.returnValue(of([]));
    dockSvcSpy.listAll.and.returnValue(of([]));

    component.ngOnInit();

    component.saveStorageArea();

    expect(component.errorMessage).toBe('Please fill in all fields correctly.');
  });

  it('saveStorageArea should call update and navigate on success', fakeAsync(() => {
    storageSvcSpy.getAll.and.returnValue(of([mockStorageArea]));
    dockSvcSpy.listAll.and.returnValue(of([mockDock1, mockDock2]));

    component.ngOnInit();

    component.selectStorageArea(mockStorageArea);

    component.form.get('docks')?.setValue([mockDock1]);

    dockSvcSpy.getById.and.callFake((id: string) => {
      const found = [mockDock1, mockDock2].find(d => d.id === id) as DockDto;
      return of(found);
    });

    storageSvcSpy.update.and.returnValue(of(mockStorageArea));

    component.saveStorageArea();

    tick();

    expect(dockSvcSpy.getById).toHaveBeenCalledWith('D1');
    expect(storageSvcSpy.update).toHaveBeenCalled();
    const [calledId, calledDto] = storageSvcSpy.update.calls.mostRecent().args;

    expect(calledId).toBe('A1');
    expect(calledDto).toEqual(jasmine.objectContaining({
      id: 'A1',
      type: 'Yard',
      location: { terminalName: 'T1', berthCode: 'B1' },
    }));

    expect(component.success).toBe('Storage area updated successfully!');
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/storage-areas']);
  }));

  it('saveStorageArea should set errorMessage if update fails', fakeAsync(() => {
    storageSvcSpy.getAll.and.returnValue(of([mockStorageArea]));
    dockSvcSpy.listAll.and.returnValue(of([mockDock1]));

    component.ngOnInit();
    component.selectStorageArea(mockStorageArea);
    component.form.get('docks')?.setValue([mockDock1]);

    dockSvcSpy.getById.and.returnValue(of(mockDock1));
    storageSvcSpy.update.and.returnValue(
      throwError(() => new Error('update failed'))
    );

    component.saveStorageArea();
    tick();

    expect(storageSvcSpy.update).toHaveBeenCalled();
    expect(component.errorMessage).toBe('Request failed. Check API and proxy settings.');
    expect(component.loading).toBeFalse();
  }));

  it('cancelEditing should reset form and navigate away', () => {
    storageSvcSpy.getAll.and.returnValue(of([mockStorageArea]));
    dockSvcSpy.listAll.and.returnValue(of([mockDock1]));

    component.ngOnInit();
    component.selectStorageArea(mockStorageArea);

    component.cancelEditing();

    expect(component.form.pristine).toBeTrue();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/storage-areas']);
  });
});
