import { TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterTestingModule } from '@angular/router/testing';
import { of, throwError } from 'rxjs';

import { StorageAreaCreateComponent } from './create.component';
import { StorageAreaService } from '../services/storage-area.service';
import { DockService } from '../../docks/services/dock.service';

import { CreatingStorageAreaDto } from '../models/storage-area.dto';
import { DockDto } from '../../docks/models/dock.dto';

describe('StorageAreaCreateComponent', () => {
  let component: StorageAreaCreateComponent;

  let storageAreaSvcSpy: jasmine.SpyObj<StorageAreaService>;
  let dockSvcSpy: jasmine.SpyObj<DockService>;

  const mockDock: DockDto = {
    id: 'D1',
    name: { firstName: 'Main', lastName: 'Dock' },
    lengthM: 100,
    depthM: 10,
    maxDraftM: 5,
    location: { terminalName: 'T1', berthCode: 'B1' },
    availability: 'Active',
    unavailability: null as any,
    resources: [],
    allowedVesselTypes: [],
  };

  const mockDocks: DockDto[] = [mockDock];

  beforeEach(async () => {
    storageAreaSvcSpy = jasmine.createSpyObj('StorageAreaService', ['create']);
    dockSvcSpy = jasmine.createSpyObj('DockService', ['listAll', 'getById']);

    dockSvcSpy.listAll.and.returnValue(of(mockDocks));
    dockSvcSpy.getById.and.returnValue(of(mockDock));
    storageAreaSvcSpy.create.and.returnValue(of({} as any));

    await TestBed.configureTestingModule({
      imports: [
        StorageAreaCreateComponent,     // standalone component
        ReactiveFormsModule,
        RouterTestingModule,
      ],
      providers: [
        { provide: StorageAreaService, useValue: storageAreaSvcSpy },
        { provide: DockService, useValue: dockSvcSpy },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(StorageAreaCreateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load docks on init', () => {
    expect(dockSvcSpy.listAll).toHaveBeenCalled();
    expect(component.docks).toEqual(mockDocks);
  });

  it('should initialize form with default values', () => {
    expect(component.form).toBeTruthy();
    expect(component.form.get('id')?.value).toBe('');
    expect(component.form.get('type')?.value).toBe('');
    expect(component.form.get('maximumCapacity')?.value).toBe(0);
    expect(component.form.get('currentOccupancy')?.value).toBe(0);
    expect(component.form.get('terminalName')?.value).toBe('');
    expect(component.form.get('berthCode')?.value).toBe('');
    expect(component.form.get('docks')?.value).toEqual([]);
  });

  it('addDockToSelection should add dock id only once', () => {
    const docksControl = component.form.get('docks');
    docksControl?.setValue([]);

    component.addDockToSelection('D1');
    expect(docksControl?.value).toEqual(['D1']);

    component.addDockToSelection('D1');
    expect(docksControl?.value).toEqual(['D1']);
  });

  it('removeDock should remove dock id from selection', () => {
    const docksControl = component.form.get('docks');
    docksControl?.setValue(['D1', 'D2']);

    component.removeDock('D1');
    expect(docksControl?.value).toEqual(['D2']);

    component.removeDock('D2');
    expect(docksControl?.value).toEqual([]);
  });

  it('createStorageArea should show error if form is invalid', () => {
    component.createStorageArea();

    expect(component.error).toBe('Please fill in all fields correctly.');
    expect(storageAreaSvcSpy.create).not.toHaveBeenCalled();
    expect(dockSvcSpy.getById).not.toHaveBeenCalled();
  });

  it('createStorageArea should call services and set success when form is valid', () => {
    component.form.setValue({
      id: 'SA1',
      type: 'Yard',
      maximumCapacity: 100,
      currentOccupancy: 50,
      terminalName: 'T1',
      berthCode: 'B1',
      complementaryInformation: 'Notes',
      docks: ['D1'],
    });

    component.createStorageArea();

    expect(dockSvcSpy.getById).toHaveBeenCalledWith('D1');

    expect(storageAreaSvcSpy.create).toHaveBeenCalled();
    const dtoArg = storageAreaSvcSpy.create.calls.mostRecent().args[0] as CreatingStorageAreaDto;

    expect(dtoArg.id).toBe('SA1');
    expect(dtoArg.type).toBe('Yard');
    expect(dtoArg.location.terminalName).toBe('T1');
    expect(dtoArg.location.berthCode).toBe('B1');
    expect(dtoArg.maximumCapacity.capacity).toBe(100);
    expect(dtoArg.currentOccupancy.capacity).toBe(50);

    expect(dtoArg.docks).toBeDefined();
    const docks = dtoArg.docks as DockDto[];
    expect(docks.length).toBe(1);
    expect(docks[0].id).toBe('D1');

    expect(component.loading).toBeFalse();
    expect(component.error).toBeNull();
    expect(component.success).toBe('Storage area created successfully!');
  });

  it('createStorageArea should handle error when fetching dock details fails', () => {
    component.form.setValue({
      id: 'SA2',
      type: 'Warehouse',
      maximumCapacity: 200,
      currentOccupancy: 0,
      terminalName: 'T2',
      berthCode: 'B2',
      complementaryInformation: '',
      docks: ['D1'],
    });

    dockSvcSpy.getById.and.returnValue(
      throwError(() => ({ message: 'Dock fetch error' }))
    );

    component.createStorageArea();

    expect(storageAreaSvcSpy.create).not.toHaveBeenCalled();
    expect(component.loading).toBeFalse();
    expect(component.error).toBe('Failed to fetch dock details. Please try again later.');
  });

  it('createStorageArea should handle error when API create fails', () => {
    component.form.setValue({
      id: 'SA3',
      type: 'Yard',
      maximumCapacity: 150,
      currentOccupancy: 10,
      terminalName: 'T3',
      berthCode: 'B3',
      complementaryInformation: 'Test',
      docks: ['D1'],
    });

    storageAreaSvcSpy.create.and.returnValue(
      throwError(() => ({ error: { message: 'API error' } }))
    );

    component.createStorageArea();

    expect(storageAreaSvcSpy.create).toHaveBeenCalled();
    expect(component.loading).toBeFalse();
    expect(component.error).toBe('API error');
  });

  it('cancelCreation should reset the form', () => {
    component.form.setValue({
      id: 'SA4',
      type: 'Yard',
      maximumCapacity: 100,
      currentOccupancy: 20,
      terminalName: 'T4',
      berthCode: 'B4',
      complementaryInformation: 'Some info',
      docks: ['D1'],
    });

    component.cancelCreation();

    expect(component.form.get('id')?.value).toBeNull();
    expect(component.form.get('type')?.value).toBeNull();
    expect(component.form.get('docks')?.value).toBeNull();
  });
});
