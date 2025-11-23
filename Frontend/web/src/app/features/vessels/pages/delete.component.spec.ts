import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { VesselDeleteComponent } from './delete.component';
import { VesselService } from '../services/vessel.service';
import { VesselDto } from '../models/vessel.dto';

describe('VesselDeleteComponent', () => {
  let component: VesselDeleteComponent;
  let vesselSvcSpy: jasmine.SpyObj<VesselService>;

  beforeEach(async () => {
    vesselSvcSpy = jasmine.createSpyObj('VesselService', ['getAll', 'delete']);

    vesselSvcSpy.getAll.and.returnValue(of([] as VesselDto[]));
    vesselSvcSpy.delete.and.returnValue(of({} as VesselDto));

    await TestBed.configureTestingModule({
      imports: [VesselDeleteComponent],
      providers: [
        { provide: VesselService, useValue: vesselSvcSpy }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(VesselDeleteComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load vessels on init', () => {
    const mockVessels: VesselDto[] = [
      {
        id: { number: 1111111, entityID: '1111111' },
        name: { firstName: 'Ever', lastName: 'Given' },
        description: 'Big ship',
        vesselType: {} as any,
        priority: 'Normal',
        operator: { firstName: 'Op', lastName: 'One' },
        ownerId: 'OWNER-1'
      }
    ];

    vesselSvcSpy.getAll.and.returnValue(of(mockVessels));

    component.loadVessels();

    expect(vesselSvcSpy.getAll).toHaveBeenCalled();
    expect(component.vesselsList).toEqual(mockVessels);
    expect(component.getErrorMessage()).toBeNull();
  });

  it('should show error when load fails', () => {
    vesselSvcSpy.getAll.and.returnValue(throwError(() => new Error('fail')));

    component.loadVessels();

    expect(component.getErrorMessage()).toBe('Failed to load vessels.');
  });

  it('confirmDelete should open modal and store vessel', () => {
    const vessel: VesselDto = {
      id: { number: 2222222, entityID: '2222222' },
      name: { firstName: 'MSC', lastName: 'Zoe' },
      description: 'A vessel',
      vesselType: {} as any,
      priority: 'High',
      operator: { firstName: 'Op', lastName: 'Two' },
      ownerId: 'OWNER-2'
    };

    component.confirmDelete(vessel);

    expect(component.showConfirm).toBeTrue();
    expect(component.vesselToDelete).toEqual(vessel);
  });

  it('cancelDelete should close modal and clear vesselToDelete', () => {
    component.showConfirm = true;
    component.vesselToDelete = {
      id: { number: 4444444, entityID: '4444444' },
      name: { firstName: 'A', lastName: 'B' },
      description: 'd',
      vesselType: {} as any,
      priority: 'Normal',
      operator: { firstName: 'X', lastName: 'Y' },
      ownerId: 'OWNER-X'
    };

    component.cancelDelete();

    expect(component.showConfirm).toBeFalse();
    expect(component.vesselToDelete).toBeNull();
  });

  it('deleteConfirmed should delete vessel and update list', () => {
    const v1: VesselDto = {
      id: { number: 1111111, entityID: '1111111' },
      name: { firstName: 'V1', lastName: 'Ship' },
      description: 'v1',
      vesselType: {} as any,
      priority: 'Low',
      operator: { firstName: 'Op', lastName: '1' },
      ownerId: 'OWNER-1'
    };
    const v2: VesselDto = {
      id: { number: 2222222, entityID: '2222222' },
      name: { firstName: 'V2', lastName: 'Ship' },
      description: 'v2',
      vesselType: {} as any,
      priority: 'High',
      operator: { firstName: 'Op', lastName: '2' },
      ownerId: 'OWNER-2'
    };

    component.vesselsList = [v1, v2];
    component.vesselToDelete = v1;
    component.showConfirm = true;

    vesselSvcSpy.delete.and.returnValue(of({} as VesselDto));

    component.deleteConfirmed();

    expect(vesselSvcSpy.delete).toHaveBeenCalledWith(1111111);
    expect(component.vesselsList).toEqual([v2]);
    expect(component.successMessage).toBe('Vessel #1111111 deleted successfully.');
    expect(component.showConfirm).toBeFalse();
    expect(component.vesselToDelete).toBeNull();
  });

  it('deleteConfirmed should handle delete failure', () => {
    const v1: VesselDto = {
      id: { number: 9999999, entityID: '9999999' },
      name: { firstName: 'Err', lastName: 'Ship' },
      description: 'v',
      vesselType: {} as any,
      priority: 'Normal',
      operator: { firstName: 'Op', lastName: '1' },
      ownerId: 'OWNER-1'
    };

    component.vesselsList = [v1];
    component.vesselToDelete = v1;
    component.showConfirm = true;

    vesselSvcSpy.delete.and.returnValue(throwError(() => new Error('fail')));

    component.deleteConfirmed();

    expect(component.errorMessage).toBe('Failed to delete vessel.');
    expect(component.vesselsList).toEqual([v1]);
    expect(component.showConfirm).toBeFalse();
  });

  it('getters should return correct values', () => {
    component.isLoading = true;
    component.errorMessage = 'msg';
    component.vesselsList = [];

    expect(component.getLoadingState()).toBeTrue();
    expect(component.getErrorMessage()).toBe('msg');
    expect(component.getVessels()).toEqual([]);
  });
});
