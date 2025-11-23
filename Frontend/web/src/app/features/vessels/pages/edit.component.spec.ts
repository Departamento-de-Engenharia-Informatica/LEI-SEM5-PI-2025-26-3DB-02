import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { VesselEditComponent } from './edit.component';
import { VesselService } from '../services/vessel.service';
import { VesselDto, VesselPriority } from '../models/vessel.dto';
import { Router } from '@angular/router';

describe('VesselEditComponent', () => {
  let component: VesselEditComponent;
  let vesselSvcSpy: jasmine.SpyObj<VesselService>;
  let routerSpy: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    vesselSvcSpy = jasmine.createSpyObj('VesselService', ['getAll', 'update']);
    routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    // default spies
    vesselSvcSpy.getAll.and.returnValue(of([] as VesselDto[]));
    vesselSvcSpy.update.and.returnValue(of({} as VesselDto));

    await TestBed.configureTestingModule({
      imports: [VesselEditComponent],
      providers: [
        { provide: VesselService, useValue: vesselSvcSpy },
        { provide: Router, useValue: routerSpy }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(VesselEditComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load vessels successfully', () => {
    const mockVessels: VesselDto[] = [
      {
        id: { number: 9074729, entityID: '9074729' },
        name: { firstName: 'Ever', lastName: 'Given' },
        description: 'Big ship',
        vesselType: {
          id: { firstName: 'Container', lastName: 'Ship' },
          description: 'Cont ship',
          dimension: { length: 400, width: 60, height: 30 },
          maxCapacity: { capacity: 20000 }
        } as any,
        priority: 'Normal',
        operator: { firstName: 'Op', lastName: 'One' },
        ownerId: 'OWNER-1'
      }
    ];

    vesselSvcSpy.getAll.and.returnValue(of(mockVessels));

    component.loadAllVessels();

    expect(vesselSvcSpy.getAll).toHaveBeenCalled();
    expect(component.vessels).toEqual(mockVessels);
    expect(component.getErrorMessage()).toBeNull();
    expect(component.getLoadingState()).toBeFalse();
  });

  it('should set errorMessage when loadAllVessels fails', () => {
    vesselSvcSpy.getAll.and.returnValue(throwError(() => new Error('fail')));

    component.loadAllVessels();

    expect(component.getErrorMessage()).toBe('Failed to load vessels.');
    expect(component.getLoadingState()).toBeFalse();
  });

  it('editVessel should set selectedVessel and patch form', () => {
    const mockVessel: VesselDto = {
      id: { number: 9074729, entityID: '9074729' },
      name: { firstName: 'MSC', lastName: 'Zoe' },
      description: 'Desc',
      vesselType: {
        id: { firstName: 'Container', lastName: 'Ship' },
        description: 'VT',
        dimension: { length: 300, width: 40, height: 20 },
        maxCapacity: { capacity: 15000 }
      } as any,
      priority: 'High',
      operator: { firstName: 'OpFirst', lastName: 'OpLast' },
      ownerId: 'OWNER-2'
    };

    component.editVessel(mockVessel);

    expect(component.selectedVessel).toEqual(mockVessel);

    const formVal = component['form'].value;
    expect(formVal.id).toBe(mockVessel.id.number);
    expect(formVal.firstName).toBe(mockVessel.name.firstName);
    expect(formVal.lastName).toBe(mockVessel.name.lastName);
    expect(formVal.description).toBe(mockVessel.description);
    expect(formVal.vesselType).toBe(mockVessel.vesselType.id.firstName);
    expect(formVal.priority).toBe(mockVessel.priority as VesselPriority);
    expect(formVal.operator.firstName).toBe(mockVessel.operator.firstName);
    expect(formVal.operator.lastName).toBe(mockVessel.operator.lastName);
    expect(formVal.ownerId).toBe(mockVessel.ownerId);
  });

  it('saveVessel should set error if form invalid or no selected vessel', () => {
    component.selectedVessel = null;
    component['form'].reset();

    component.saveVessel();

    expect(component.getErrorMessage()).toBe('Please fill in all fields correctly.');
  });

  it('saveVessel should set error on invalid IMO number', () => {
    const mockVessel: VesselDto = {
      id: { number: 9074729, entityID: '9074729' },
      name: { firstName: 'Test', lastName: 'Ship' },
      description: 'Desc',
      vesselType: {
        id: { firstName: 'Container', lastName: 'Ship' },
        description: 'VT',
        dimension: { length: 300, width: 40, height: 20 },
        maxCapacity: { capacity: 15000 }
      } as any,
      priority: 'Normal',
      operator: { firstName: 'Op', lastName: 'One' },
      ownerId: 'OWNER-1'
    };

    component.editVessel(mockVessel);

    component['form'].patchValue({ id: 'not-a-number' });

    component.saveVessel();

    expect(component.getErrorMessage()).toContain('Invalid IMO number');
    expect(vesselSvcSpy.update).not.toHaveBeenCalled();
  });

  it('saveVessel should call update and reload vessels on success', () => {
    const mockVessel: VesselDto = {
      id: { number: 9074729, entityID: '9074729' },
      name: { firstName: 'Old', lastName: 'Name' },
      description: 'Old desc',
      vesselType: {
        id: { firstName: 'Container', lastName: 'Ship' },
        description: 'VT',
        dimension: { length: 300, width: 40, height: 20 },
        maxCapacity: { capacity: 15000 }
      } as any,
      priority: 'Low',
      operator: { firstName: 'Op', lastName: 'Two' },
      ownerId: 'OWNER-3'
    };

    component.editVessel(mockVessel);

    vesselSvcSpy.getAll.and.returnValue(of([mockVessel]));
    vesselSvcSpy.update.and.returnValue(of(mockVessel));

    component.saveVessel();

    expect(vesselSvcSpy.update).toHaveBeenCalled();
    const updatedArg = vesselSvcSpy.update.calls.mostRecent().args[0] as VesselDto;
    expect(updatedArg.id.number).toBe(9074729);
    expect(updatedArg.name.firstName).toBe('Old');
    expect(updatedArg.vesselType.id.lastName).toBe('Ship');

    expect(component.selectedVessel).toBeNull();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/app/vessels']);
  });

  it('saveVessel should set error on update failure', () => {
    const mockVessel: VesselDto = {
      id: { number: 9074729, entityID: '9074729' },
      name: { firstName: 'X', lastName: 'Y' },
      description: 'Desc',
      vesselType: {
        id: { firstName: 'Container', lastName: 'Ship' },
        description: 'VT',
        dimension: { length: 300, width: 40, height: 20 },
        maxCapacity: { capacity: 15000 }
      } as any,
      priority: 'Normal',
      operator: { firstName: 'Op', lastName: 'One' },
      ownerId: 'OWNER-1'
    };

    component.editVessel(mockVessel);
    vesselSvcSpy.update.and.returnValue(throwError(() => new Error('fail')));

    component.saveVessel();

    expect(component.getErrorMessage()).toBe('Failed to update vessel');
    expect(component.getLoadingState()).toBeFalse();
  });

  it('getters should return correct values', () => {
    component.vessels = [];
    component.loading = true;
    component.errorMessage = 'some error';

    expect(component.getVessels()).toEqual([]);
    expect(component.getLoadingState()).toBeTrue();
    expect(component.getErrorMessage()).toBe('some error');
  });
});
