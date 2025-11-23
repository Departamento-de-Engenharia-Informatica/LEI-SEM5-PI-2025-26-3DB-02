import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { VesselListComponent } from './list.component';
import { VesselService } from '../services/vessel.service';
import { VesselTypeService } from '../../vessel-types/services/vessel-type.service';
import { VesselDto } from '../models/vessel.dto';
import { VesselTypeDto } from '../../vessel-types/models/vessel-type.dto';

describe('VesselListComponent', () => {
  let component: VesselListComponent;
  let vesselSvcSpy: jasmine.SpyObj<VesselService>;
  let vesselTypeSvcSpy: jasmine.SpyObj<VesselTypeService>;

  beforeEach(async () => {
    vesselSvcSpy = jasmine.createSpyObj('VesselService', [
      'getAll',
      'getById',
      'getByName',
      'getByOperator',
      'getByVesselType'
    ]);

    vesselTypeSvcSpy = jasmine.createSpyObj('VesselTypeService', ['getAll']);

    vesselSvcSpy.getAll.and.returnValue(of([] as VesselDto[]));
    vesselSvcSpy.getById.and.returnValue(of({} as VesselDto));
    vesselSvcSpy.getByName.and.returnValue(of({} as VesselDto));
    vesselSvcSpy.getByOperator.and.returnValue(of({} as VesselDto));
    vesselSvcSpy.getByVesselType.and.returnValue(of([] as VesselDto[]));

    vesselTypeSvcSpy.getAll.and.returnValue(of([] as VesselTypeDto[]));

    await TestBed.configureTestingModule({
      imports: [VesselListComponent],
      providers: [
        { provide: VesselService, useValue: vesselSvcSpy },
        { provide: VesselTypeService, useValue: vesselTypeSvcSpy }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(VesselListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load vessel types on init', () => {
    const mockTypes: VesselTypeDto[] = [
      {
        id: { firstName: 'Container', lastName: 'Ship' },
        description: 'Container ship',
        dimension: { length: 300, width: 40, height: 20 },
        maxCapacity: { capacity: 15000 }
      }
    ];

    vesselTypeSvcSpy.getAll.and.returnValue(of(mockTypes));

    component.ngOnInit();

    expect(vesselTypeSvcSpy.getAll).toHaveBeenCalled();
    expect(component.vesselTypes).toEqual(mockTypes);
    expect(component.getErrorMessage()).toBeNull();
  });

  it('should set errorMessage when failing to load vessel types', () => {
    vesselTypeSvcSpy.getAll.and.returnValue(throwError(() => new Error('fail')));

    component.ngOnInit();

    expect(component.getErrorMessage()).toBe('Failed to load vessel types.');
  });

  it('should load all vessels successfully', () => {
    const mockVessels: VesselDto[] = [
      {
        id: { number: 9074729, entityID: '9074729' },
        name: { firstName: 'Ever', lastName: 'Given' },
        description: 'Big ship',
        vesselType: {
          id: { firstName: 'Container', lastName: 'Ship' },
          description: 'VT',
          dimension: { length: 400, width: 60, height: 30 },
          maxCapacity: { capacity: 20000 }
        },
        priority: 'Normal',
        operator: { firstName: 'Op', lastName: 'One' },
        ownerId: 'OWNER-1'
      }
    ];

    vesselSvcSpy.getAll.and.returnValue(of(mockVessels));

    component.loadAllVessels();

    expect(vesselSvcSpy.getAll).toHaveBeenCalled();
    expect(component.getVessels()).toEqual(mockVessels);
    expect(component.getLoadingState()).toBeFalse();
    expect(component.getErrorMessage()).toBeNull();
  });

  it('should set errorMessage when loadAllVessels fails', () => {
    vesselSvcSpy.getAll.and.returnValue(throwError(() => new Error('fail')));

    component.loadAllVessels();

    expect(component.getErrorMessage()).toBe('Failed to load vessels.');
    expect(component.getLoadingState()).toBeFalse();
  });

  it('should fetch vessel by IMO successfully', () => {
    const mockVessel: VesselDto = {
      id: { number: 9074729, entityID: '9074729' },
      name: { firstName: 'MSC', lastName: 'Zoe' },
      description: 'Desc',
      vesselType: {
        id: { firstName: 'Container', lastName: 'Ship' },
        description: 'VT',
        dimension: { length: 300, width: 40, height: 20 },
        maxCapacity: { capacity: 15000 }
      },
      priority: 'High',
      operator: { firstName: 'OpFirst', lastName: 'OpLast' },
      ownerId: 'OWNER-2'
    };

    component.imoCode = '9074729';
    vesselSvcSpy.getById.and.returnValue(of(mockVessel));

    component.fetchByImo();

    expect(vesselSvcSpy.getById).toHaveBeenCalledWith(9074729);
    expect(component.vesselByImo).toEqual(mockVessel);
    expect(component.errorImo).toBeNull();
  });

  it('should set errorImo when fetchByImo fails', () => {
    component.imoCode = '9074729';
    vesselSvcSpy.getById.and.returnValue(
      throwError(() => ({ error: { message: 'Not found' } }))
    );

    component.fetchByImo();

    expect(component.errorImo).toBe('Not found');
    expect(component.loadingImo).toBeFalse();
  });

  it('should fetch vessel by name successfully', () => {
    const mockVessel: VesselDto = {
      id: { number: 9074729, entityID: '9074729' },
      name: { firstName: 'Ever', lastName: 'Given' },
      description: 'Desc',
      vesselType: {
        id: { firstName: 'Container', lastName: 'Ship' },
        description: 'VT',
        dimension: { length: 300, width: 40, height: 20 },
        maxCapacity: { capacity: 15000 }
      },
      priority: 'Normal',
      operator: { firstName: 'OpFirst', lastName: 'OpLast' },
      ownerId: 'OWNER-3'
    };

    component.vesselName = 'Ever Given';
    vesselSvcSpy.getByName.and.returnValue(of(mockVessel));

    component.fetchByName();

    expect(vesselSvcSpy.getByName).toHaveBeenCalledWith('Ever Given');
    expect(component.vesselByName).toEqual(mockVessel);
    expect(component.errorName).toBeNull();
  });

  it('should set errorName when fetchByName fails', () => {
    component.vesselName = 'Ever Given';
    vesselSvcSpy.getByName.and.returnValue(
      throwError(() => ({ error: { message: 'Not found' } }))
    );

    component.fetchByName();

    expect(component.errorName).toBe('Not found');
    expect(component.loadingName).toBeFalse();
  });

  it('should fetch vessel by operator successfully', () => {
    const mockVessel: VesselDto = {
      id: { number: 9074729, entityID: '9074729' },
      name: { firstName: 'Ship', lastName: 'One' },
      description: 'Desc',
      vesselType: {
        id: { firstName: 'Container', lastName: 'Ship' },
        description: 'VT',
        dimension: { length: 300, width: 40, height: 20 },
        maxCapacity: { capacity: 15000 }
      },
      priority: 'Low',
      operator: { firstName: 'OpFirst', lastName: 'OpLast' },
      ownerId: 'OWNER-4'
    };

    component.operatorName = 'OpFirst OpLast';
    vesselSvcSpy.getByOperator.and.returnValue(of(mockVessel));

    component.fetchByOperator();

    expect(vesselSvcSpy.getByOperator).toHaveBeenCalledWith('OpFirst OpLast');
    expect(component.vesselByOperator).toEqual(mockVessel);
    expect(component.errorOperator).toBeNull();
  });

  it('should set errorOperator when fetchByOperator fails', () => {
    component.operatorName = 'OpFirst OpLast';
    vesselSvcSpy.getByOperator.and.returnValue(
      throwError(() => ({ error: { message: 'Not found' } }))
    );

    component.fetchByOperator();

    expect(component.errorOperator).toBe('Not found');
    expect(component.loadingOperator).toBeFalse();
  });

  it('should fetch vessels by vessel type successfully', () => {
    const mockType: VesselTypeDto = {
      id: { firstName: 'Container', lastName: 'Ship' },
      description: 'VT',
      dimension: { length: 300, width: 40, height: 20 },
      maxCapacity: { capacity: 15000 }
    };

    const mockVessels: VesselDto[] = [
      {
        id: { number: 9074729, entityID: '9074729' },
        name: { firstName: 'Ever', lastName: 'Given' },
        description: 'Desc',
        vesselType: mockType,
        priority: 'Normal',
        operator: { firstName: 'OpFirst', lastName: 'OpLast' },
        ownerId: 'OWNER-5'
      }
    ];

    component.vesselTypes = [mockType];
    component.vesselTypeId = 'Container Ship';

    vesselSvcSpy.getByVesselType.and.returnValue(of(mockVessels));

    component.fetchByVesselType();

    expect(vesselSvcSpy.getByVesselType).toHaveBeenCalledWith(mockType);
    expect(component.vesselsByVesselType).toEqual(mockVessels);
    expect(component.errorVesselType).toBeNull();
  });

  it('should set errorVesselType if selectedVesselType not found', () => {
    component.vesselTypes = [];
    component.vesselTypeId = 'Something';

    component.fetchByVesselType();

    expect(component.errorVesselType).toBe('Invalid Vessel Type selected.');
    expect(component.loadingVesselType).toBeFalse();
    expect(vesselSvcSpy.getByVesselType).not.toHaveBeenCalled();
  });

  it('should set errorVesselType if vesselTypeId empty', () => {
    component.vesselTypes = [];
    component.vesselTypeId = '';

    component.fetchByVesselType();

    expect(component.errorVesselType).toBe('Invalid Vessel Type selected.');
    expect(component.loadingVesselType).toBeFalse();
    expect(vesselSvcSpy.getByVesselType).not.toHaveBeenCalled();
  });

  it('getters should return correct values', () => {
    component.vesselsList = [];
    component.isLoading = true;
    component.errorMessage = 'some error';

    expect(component.getVessels()).toEqual([]);
    expect(component.getLoadingState()).toBeTrue();
    expect(component.getErrorMessage()).toBe('some error');
  });
});
