import { ComponentFixture, TestBed, fakeAsync, tick, flush } from '@angular/core/testing';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';

import { CreateDockComponent } from './create.component';
import { DockService } from '../services/dock.service';
import { VesselTypeService } from '../../vessel-types/services/vessel-type.service';
import { ResourceService } from '../../resources/services/resource.service';

import { VesselTypeDto } from '../../vessel-types/models/vessel-type.dto';
import { ResourceDTO } from '../../resources/models/resource.dto';
import { DockDto } from '../models/dock.dto';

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

const CREATED_DOCK_MOCK: DockDto = {
  id: 'NEW-DOCK-1',
  name: { firstName: 'New', lastName: 'Dock' },
  location: { terminalName: 'X', berthCode: 'Y' },
  availability: 'Active',
  allowedVesselTypes: [],
  resources: [],
  lengthM: 50,
  depthM: 5,
  maxDraftM: 4,
};


describe('CreateDockComponent', () => {
  let component: CreateDockComponent;
  let fixture: ComponentFixture<CreateDockComponent>;
  let dockServiceSpy: jasmine.SpyObj<DockService>;
  let vesselTypeServiceSpy: jasmine.SpyObj<VesselTypeService>;
  let resourceServiceSpy: jasmine.SpyObj<ResourceService>;
  let alertSpy: jasmine.Spy;

  beforeEach(async () => {
    dockServiceSpy = jasmine.createSpyObj('DockService', ['create']);
    vesselTypeServiceSpy = jasmine.createSpyObj('VesselTypeService', ['getAll']);
    resourceServiceSpy = jasmine.createSpyObj('ResourceService', ['list']);

    await TestBed.configureTestingModule({
      imports: [CreateDockComponent, ReactiveFormsModule],
      providers: [
        FormBuilder,
        { provide: DockService, useValue: dockServiceSpy },
        { provide: VesselTypeService, useValue: vesselTypeServiceSpy },
        { provide: ResourceService, useValue: resourceServiceSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CreateDockComponent);
    component = fixture.componentInstance;
    alertSpy = spyOn(window, 'alert');

    vesselTypeServiceSpy.getAll.and.returnValue(of(MOCK_VESSEL_TYPES));
    resourceServiceSpy.list.and.returnValue(of(MOCK_RESOURCES));

    component.ngOnInit();
    fixture.detectChanges();
  });

  it('should create the component', fakeAsync(() => {
    flush();
    expect(component).toBeTruthy();
  }));

  it('should load initial data successfully on ngOnInit', fakeAsync(() => {
    flush();
    expect(vesselTypeServiceSpy.getAll).toHaveBeenCalled();
    expect(resourceServiceSpy.list).toHaveBeenCalled();
    expect(component.possibleVesselTypes.length).toBe(2);
    expect(component.possibleResources.length).toBe(2);
    expect(component.error).toBeNull();
  }));

  it('should set error message if vessel types fail to load', fakeAsync(() => {
    vesselTypeServiceSpy.getAll.and.returnValue(throwError(() => new Error('Vessel type load failed')));
    component.ngOnInit();
    flush();
    expect(component.error).toBe('Failed to load vessel types');
  }));

  it('should set error message if resources fail to load', fakeAsync(() => {
    resourceServiceSpy.list.and.returnValue(throwError(() => new Error('Resource load failed')));
    component.ngOnInit();
    flush();
    expect(component.error).toBe('Failed to load resources');
  }));

  it('should be invalid when required fields are empty', () => {
    component.form.patchValue({
      id: '',
      name: 'One',
      availability: '',
      location: { terminalName: '', berthCode: '' }
    });
    expect(component.form.invalid).toBeTrue();
    expect(component.form.get('id')?.hasError('required')).toBeTrue();
    expect(component.form.get('name')?.hasError('twoNamesRequired')).toBeTrue();
  });

  it('should add vessel type on toggle if checked', () => {
    component.form.patchValue({ allowedVesselTypes: [] });
    const event = { target: { checked: true } } as unknown as Event;

    component.toggleVesselType('Cargo', 'Ship', event);

    const types = component.form.value.allowedVesselTypes;
    expect(types).toContain('Cargo Ship');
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
    expect(dockServiceSpy.create).not.toHaveBeenCalled();
  });

  it('should block submission if availability is Unavailable and unavailability details are missing', () => {
    component.form.patchValue({
      id: 'D1',
      name: 'Test Dock',
      location: { terminalName: 'T1', berthCode: 'B1' },
      availability: 'Unavailable',
      unavailabilityStart: '', // Missing
      unavailabilityEnd: '2025-01-02T00:00:00Z',
      unavailabilityReason: 'Reason',
      unavailabilityKind: 'Maintenance',
      allowedVesselTypes: [],
      allowedResources: [],
    });

    component.submit();

    expect(component.error).toBe('Unavailability details are required when the availability is set to "Unavailable".');
    expect(dockServiceSpy.create).not.toHaveBeenCalled();
  });


  it('should call dockService.create with correct payload on success', fakeAsync(() => {
    flush();

    dockServiceSpy.create.and.returnValue(of(CREATED_DOCK_MOCK));

    component.form.patchValue({
      id: CREATED_DOCK_MOCK.id,
      name: 'New Dock',
      location: { terminalName: 'Port X', berthCode: 'Berth Y' },
      availability: 'Active',
      lengthM: 50,
      depthM: 5,
      maxDraftM: 4,
      allowedVesselTypes: ['Cargo Ship'],
      allowedResources: ['R1'],
    });

    component.submit();

    flush();
    tick(0);

    expect(dockServiceSpy.create).toHaveBeenCalledTimes(1);
    const args = dockServiceSpy.create.calls.mostRecent().args;
    const payload = args[0];

    expect(payload.id).toBe('NEW-DOCK-1');
    expect(payload.name.firstName).toBe('New');
    expect(payload.location.terminalName).toBe('Port X');
    expect(payload.unavailability).toBeUndefined();
    expect(payload.allowedVesselTypes!.length).toBe(1);
    expect(payload.resources!.length).toBe(1);
    expect(component.created?.id).toBe(CREATED_DOCK_MOCK.id);

    expect(alertSpy).toHaveBeenCalledWith('Dock created successfully!');
    expect(component.loading).toBeFalse();
  }));

  it('should reset form after successful creation', fakeAsync(() => {
    flush();
    dockServiceSpy.create.and.returnValue(of(CREATED_DOCK_MOCK));
    spyOn(component, 'resetForm');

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
    tick(0);

    expect(component.resetForm).toHaveBeenCalled();
  }));

  it('should handle service error during creation', fakeAsync(() => {
    dockServiceSpy.create.and.returnValue(throwError(() => new HttpErrorResponse({ error: { message: 'Creation Forbidden' } })));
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
    expect(alertSpy).toHaveBeenCalledWith(expectedErrorMessage);
  }));
});
