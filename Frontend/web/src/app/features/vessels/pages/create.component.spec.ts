import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { VesselCreateComponent } from './create.component';
import { VesselService } from '../services/vessel.service';
import { VesselTypeService } from '../../vessel-types/services/vessel-type.service';
import { ShippingAgentOrgService } from '../../shipping-agents/orgs/services/shipping-agent-org.service';
import { VesselTypeDto } from '../../vessel-types/models/vessel-type.dto';
import { CreatingVesselDto, VesselPriority } from '../models/vessel.dto';
import { Router } from '@angular/router';
import { ShippingAgentOrgDto } from '../../shipping-agents/orgs/models/shipping-agent-org.dto';

describe('VesselCreateComponent', () => {
  let component: VesselCreateComponent;

  let vesselSvcSpy: jasmine.SpyObj<VesselService>;
  let vesselTypeSvcSpy: jasmine.SpyObj<VesselTypeService>;
  let shippingAgentSvcSpy: jasmine.SpyObj<ShippingAgentOrgService>;
  let routerSpy: jasmine.SpyObj<Router>;

  const mockVesselType: VesselTypeDto = {
    id: { firstName: 'Container', lastName: 'Ship' },
    description: 'Big container vessel',
    dimension: { length: 400, width: 60, height: 70 },
    maxCapacity: { capacity: 20000 }
  };

  const mockOrg = {
    taxNumber: { entityID: 'TAX123' },
    name: { firstName: 'ACME', lastName: 'Shipping' }
  } as unknown as ShippingAgentOrgDto;

  beforeEach(async () => {
    vesselSvcSpy = jasmine.createSpyObj('VesselService', ['create']);
    vesselTypeSvcSpy = jasmine.createSpyObj('VesselTypeService', ['getAll']);
    shippingAgentSvcSpy = jasmine.createSpyObj('ShippingAgentOrgService', ['getAll']);
    routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    vesselTypeSvcSpy.getAll.and.returnValue(of([] as VesselTypeDto[]));
    shippingAgentSvcSpy.getAll.and.returnValue(of([] as ShippingAgentOrgDto[]));
    vesselSvcSpy.create.and.returnValue(of({} as any));

    await TestBed.configureTestingModule({
      imports: [VesselCreateComponent],
      providers: [
        { provide: VesselService, useValue: vesselSvcSpy },
        { provide: VesselTypeService, useValue: vesselTypeSvcSpy },
        { provide: ShippingAgentOrgService, useValue: shippingAgentSvcSpy },
        { provide: Router, useValue: routerSpy }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(VesselCreateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(component.form).toBeDefined();
  });

  it('should load vessel types and owner IDs on init (success)', () => {
    const types: VesselTypeDto[] = [mockVesselType];
    const orgs: ShippingAgentOrgDto[] = [mockOrg];

    vesselTypeSvcSpy.getAll.and.returnValue(of(types));
    shippingAgentSvcSpy.getAll.and.returnValue(of(orgs));

    component.ngOnInit();

    expect(vesselTypeSvcSpy.getAll).toHaveBeenCalled();
    expect(shippingAgentSvcSpy.getAll).toHaveBeenCalled();

    expect(component.vesselTypes).toEqual(types);
    expect(component.ownerIds).toEqual([
      {
        id: 'TAX123',
        name: 'TAX123 - ACME Shipping'
      }
    ]);
    expect(component.error).toBeNull();
  });

  it('should set error if vessel types fail to load', () => {
    vesselTypeSvcSpy.getAll.and.returnValue(throwError(() => new Error('fail')));
    shippingAgentSvcSpy.getAll.and.returnValue(of([] as ShippingAgentOrgDto[]));

    component.ngOnInit();

    expect(component.error).toBe('Failed to load vessel types.');
  });

  it('should set error if owner IDs fail to load', () => {
    vesselTypeSvcSpy.getAll.and.returnValue(of([] as VesselTypeDto[]));
    shippingAgentSvcSpy.getAll.and.returnValue(throwError(() => new Error('fail')));

    component.ngOnInit();

    expect(component.error).toBe('Failed to load owner IDs.');
  });

  it('should not call service.create when form is invalid', () => {
    component.createVessel();

    expect(component.error).toBe('Please fill in all fields correctly.');
    expect(vesselSvcSpy.create).not.toHaveBeenCalled();
  });

  it('should set error when IMO is invalid and not call service', () => {
    component.form.patchValue({
      id: '123', // invalid IMO
      firstName: 'Test',
      lastName: 'Vessel',
      description: 'Desc',
      vesselType: mockVesselType,
      priority: 'Normal' as VesselPriority,
      operatorFirstName: 'Op',
      operatorLastName: 'Erator',
      ownerId: 'TAX123'
    });

    expect(component.form.valid).toBeTrue();

    component.createVessel();

    expect(component.error).toContain('Invalid IMO number');
    expect(vesselSvcSpy.create).not.toHaveBeenCalled();
  });

  it('should call service.create with a valid vessel and set success message', () => {
    const validImo = '1000007';

    vesselTypeSvcSpy.getAll.and.returnValue(of([mockVesselType]));
    shippingAgentSvcSpy.getAll.and.returnValue(of([mockOrg] as ShippingAgentOrgDto[]));
    component.ngOnInit();

    component.form.patchValue({
      id: validImo,
      firstName: 'Ever',
      lastName: 'Given',
      description: 'Super large container vessel',
      vesselType: mockVesselType,
      priority: 'High' as VesselPriority,
      operatorFirstName: 'John',
      operatorLastName: 'Doe',
      ownerId: 'TAX123'
    });

    expect(component.form.valid).toBeTrue();

    vesselSvcSpy.create.and.returnValue(of({} as CreatingVesselDto));

    component.createVessel();

    expect(vesselSvcSpy.create).toHaveBeenCalledTimes(1);

    const sentDto = vesselSvcSpy.create.calls.mostRecent().args[0] as CreatingVesselDto;
    expect(sentDto.name.firstName).toBe('Ever');
    expect(sentDto.name.lastName).toBe('Given');
    expect(sentDto.description).toBe('Super large container vessel');
    expect(sentDto.vesselType).toEqual(mockVesselType);
    expect(sentDto.priority).toBe('High');
    expect(sentDto.ownerId).toBe('TAX123');

    expect(component.loading).toBeFalse();
    expect(component.success).toBe('Vessel created successfully!');
    expect(component.error).toBeNull();
  });

  it('should handle backend error on create', () => {
    const validImo = '1000007';

    vesselTypeSvcSpy.getAll.and.returnValue(of([mockVesselType]));
    shippingAgentSvcSpy.getAll.and.returnValue(of([mockOrg] as ShippingAgentOrgDto[]));
    component.ngOnInit();

    component.form.patchValue({
      id: validImo,
      firstName: 'Error',
      lastName: 'Vessel',
      description: 'Will fail',
      vesselType: mockVesselType,
      priority: 'Normal' as VesselPriority,
      operatorFirstName: 'Op',
      operatorLastName: 'Erator',
      ownerId: 'TAX123'
    });

    const backendError = { error: { message: 'Backend failure' } };
    vesselSvcSpy.create.and.returnValue(throwError(() => backendError));

    component.createVessel();

    expect(vesselSvcSpy.create).toHaveBeenCalled();
    expect(component.loading).toBeFalse();
    expect(component.error).toBe('Backend failure');
    expect(component.success).toBeNull();
  });

  it('cancelCreation should reset the form', () => {
    component.form.patchValue({
      id: '1234567',
      firstName: 'Something',
      lastName: 'Else',
      description: 'Desc',
      vesselType: mockVesselType,
      priority: 'Normal' as VesselPriority,
      operatorFirstName: 'Op',
      operatorLastName: 'Erator',
      ownerId: 'TAX123'
    });

    component.cancelCreation();

    expect(component.form.get('id')?.value).toBeNull();
    expect(component.form.get('firstName')?.value).toBeNull();
  });
});
