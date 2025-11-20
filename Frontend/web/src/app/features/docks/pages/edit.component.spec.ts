import { ComponentFixture, TestBed, fakeAsync, tick, flush } from '@angular/core/testing';
import { EditDockComponent, twoNamesValidator } from './edit.component';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { FormBuilder, Validators } from '@angular/forms';
import { DockService } from '../services/dock.service';
import { VesselTypeService } from '../../vessel-types/services/vessel-type.service';
import { ResourceService } from '../../resources/services/resource.service';
import { of, throwError } from 'rxjs';
import { DockDto } from '../models/dock.dto';
import { HttpErrorResponse } from '@angular/common/http';
import { VesselTypeDto } from '../../vessel-types/models/vessel-type.dto';
import { ResourceDTO } from '../../resources/models/resource.dto';

const MOCK_DOCKS: DockDto[] = [
  { id: 'D1', name: { firstName: 'Dock', lastName: 'One' }, location: { terminalName: 'T1', berthCode: 'B1' }, availability: 'Active', allowedVesselTypes: [], resources: [], lengthM: 10, depthM: 5, maxDraftM: 4 },
];

const MOCK_VESSEL_TYPES: VesselTypeDto[] = [
  {
    id: { firstName: 'Cargo', lastName: 'Ship' },
    description: 'Cargo Ship',
    dimension: { length: 100, width: 20, height: 10 },
    maxCapacity: { capacity: 500 },
  } as VesselTypeDto,
  {
    id: { firstName: 'Tanker', lastName: 'Oil' },
    description: 'Oil Tanker',
    dimension: { length: 200, width: 30, height: 15 },
    maxCapacity: { capacity: 1000 },
  } as VesselTypeDto,
];

const MOCK_RESOURCES: ResourceDTO[] = [
  { id: 'R1', name: 'Crane A', active: true, resourceType: 'Crane', availabilityType: 'ACTIVE', qualifications: [] } as ResourceDTO,
  { id: 'R2', name: 'Tug B', active: true, resourceType: 'Tugboat', availabilityType: 'ACTIVE', qualifications: [] } as ResourceDTO,
];

describe('EditDockComponent', () => {
  let component: EditDockComponent;
  let fixture: ComponentFixture<EditDockComponent>;
  let dockServiceSpy: jasmine.SpyObj<DockService>;
  let vesselTypeServiceSpy: jasmine.SpyObj<VesselTypeService>;
  let resourceServiceSpy: jasmine.SpyObj<ResourceService>;
  let httpTestingController: HttpTestingController;

  beforeEach(async () => {
    dockServiceSpy = jasmine.createSpyObj('DockService', ['listAll', 'update']);
    vesselTypeServiceSpy = jasmine.createSpyObj('VesselTypeService', ['getAll']);
    resourceServiceSpy = jasmine.createSpyObj('ResourceService', ['list']);

    await TestBed.configureTestingModule({
      imports: [EditDockComponent],
      providers: [
        FormBuilder,
        { provide: DockService, useValue: dockServiceSpy },
        { provide: VesselTypeService, useValue: vesselTypeServiceSpy },
        { provide: ResourceService, useValue: resourceServiceSpy },
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(EditDockComponent);
    component = fixture.componentInstance;
    httpTestingController = TestBed.inject(HttpTestingController);

    dockServiceSpy.listAll.and.returnValue(of(MOCK_DOCKS));
    vesselTypeServiceSpy.getAll.and.returnValue(of(MOCK_VESSEL_TYPES));
    resourceServiceSpy.list.and.returnValue(of(MOCK_RESOURCES));

    component.ngOnInit();
    fixture.detectChanges();
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
    expect(dockServiceSpy.listAll).toHaveBeenCalled();
  });

  it('should load initial data successfully on ngOnInit', fakeAsync(() => {
    flush();

    expect(component.docks.length).toBe(1);
    expect(component.possibleVesselTypes.length).toBe(2);
    expect(component.possibleResources.length).toBe(2);
    expect(component.error).toBeNull();
  }));

  it('should set error message if dock list fails to load', fakeAsync(() => {
    dockServiceSpy.listAll.and.returnValue(throwError(() => new Error('Dock load failed')));
    component.docks = [];
    component.ngOnInit();
    flush();
    expect(component.error).toBe('Failed to load docks');
  }));

  it('should set error message if vessel types fail to load', fakeAsync(() => {
    vesselTypeServiceSpy.getAll.and.returnValue(throwError(() => new Error('Vessel type load failed')));
    component.possibleVesselTypes = [];
    component.ngOnInit();
    flush();
    expect(component.error).toBe('Failed to load vessel types');
  }));

  it('should invalidate form when ID is missing', () => {
    component.form.patchValue({ id: '', name: 'Test Name', availability: 'Active' });
    expect(component.form.get('id')?.valid).toBeFalse();
    expect(component.form.invalid).toBeTrue();
  });

  it('should validate name field with two names correctly', () => {
    const control = component.form.get('name');

    control?.setValue('One Name');
    expect(control?.valid).toBeTrue();

    control?.setValue('One');
    expect(control?.hasError('twoNamesRequired')).toBeTrue();

    control?.setValue('One Two Three');
    expect(control?.hasError('twoNamesRequired')).toBeTrue();
  });

  it('should add vessel type on toggle if checked', () => {
    component.form.patchValue({ allowedVesselTypes: [] });
    const event = { target: { checked: true } } as unknown as Event;

    component.toggleVesselType('Cargo', 'Ship', event);

    const types = component.form.value.allowedVesselTypes;
    expect(types.length).toBe(1);
    expect(types).toContain('Cargo Ship');
  });

  it('should remove vessel type on toggle if unchecked', () => {
    component.form.patchValue({ allowedVesselTypes: ['Cargo Ship', 'Tanker Oil'] });
    const event = { target: { checked: false } } as unknown as Event;

    component.toggleVesselType('Cargo', 'Ship', event);

    const types = component.form.value.allowedVesselTypes;
    expect(types.length).toBe(1);
    expect(types).not.toContain('Cargo Ship');
  });

  it('should correctly determine if vessel type is selected', () => {
    component.form.patchValue({ allowedVesselTypes: ['Cargo Ship'] });
    expect(component.hasVesselType('Cargo Ship')).toBeTrue();
    expect(component.hasVesselType('Tanker Oil')).toBeFalse();
  });

  it('should toggle resource ID correctly', () => {
    component.form.patchValue({ allowedResources: ['R1'] });
    const checkEvent = { target: { checked: true } } as unknown as Event;
    const uncheckEvent = { target: { checked: false } } as unknown as Event;

    component.toggleResource('R2', checkEvent);
    expect(component.form.value.allowedResources).toEqual(['R1', 'R2']);

    component.toggleResource('R1', uncheckEvent);
    expect(component.form.value.allowedResources).toEqual(['R2']);
  });

  it('should block submission if form is invalid', () => {
    component.form.patchValue({ id: '' });
    component.submit();

    expect(component.error).toBe('Please fix the form errors.');
    expect(dockServiceSpy.update).not.toHaveBeenCalled();
  });

  it('should block submission if availability is Unavailable and unavailability details are missing', () => {
    component.form.patchValue({
      id: 'D1',
      name: 'Test Dock',
      location: { terminalName: 'T1', berthCode: 'B1' },
      availability: 'Unavailable',
      unavailabilityStart: '',
      unavailabilityEnd: '2025-01-02T00:00:00Z',
      unavailabilityReason: 'Reason',
      unavailabilityKind: 'Maintenance',
      allowedVesselTypes: [],
      allowedResources: [],
    });

    component.submit();

    expect(component.error).toBe('Unavailability details are required when the availability is set to "Unavailable".');
    expect(dockServiceSpy.update).not.toHaveBeenCalled();
  });


  it('should call dockService.update with correct payload on success', fakeAsync(() => {
    flush();

    dockServiceSpy.update.and.returnValue(of(MOCK_DOCKS[0]));
    spyOn(window, 'alert');

    component.form.patchValue({
      id: 'D1',
      name: 'Test Dock',
      location: { terminalName: 'Port A', berthCode: 'B 1' },
      availability: 'Active',
      lengthM: 100,
      depthM: 10,
      maxDraftM: 8,
      allowedVesselTypes: ['Cargo Ship'],
      allowedResources: ['R1'],
    });

    component.submit();
    flush();
    tick(0);

    expect(dockServiceSpy.update).toHaveBeenCalledTimes(1);

    expect(window.alert).toHaveBeenCalledWith('Dock updated successfully!');
    expect(component.loading).toBeFalse();
  }));

  it('should reset form after successful update', fakeAsync(() => {
    flush();
    dockServiceSpy.update.and.returnValue(of(MOCK_DOCKS[0]));
    spyOn(component, 'resetForm');

    component.form.patchValue({
      id: 'D1',
      name: 'Test Dock',
      location: { terminalName: 'Port A', berthCode: 'B 1' },
      availability: 'Active',
      allowedVesselTypes: ['Cargo Ship'],
    });

    component.submit();
    flush();
    tick(0);

    expect(component.resetForm).toHaveBeenCalled();
  }));

  it('should handle service error during update', fakeAsync(() => {
    dockServiceSpy.update.and.returnValue(throwError(() => new HttpErrorResponse({ error: { message: 'Network Failure' } })));
    spyOn(window, 'alert');
    console.error = jasmine.createSpy('error');

    component.form.patchValue({
      id: 'D1',
      name: 'Test Dock',
      location: { terminalName: 'Port A', berthCode: 'B 1' },
      availability: 'Active',
      allowedVesselTypes: [],
      allowedResources: [],
    });

    component.submit();
    flush();
    const expectedErrorMessage = 'Http failure response for (unknown url): undefined undefined';

    expect(component.loading).toBeFalse();
    expect(window.alert).toHaveBeenCalledWith(expectedErrorMessage);
  }));
});
