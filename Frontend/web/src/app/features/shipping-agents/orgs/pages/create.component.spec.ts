import { TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { of, throwError } from 'rxjs';

import { OrgCreateComponent } from './create.component';
import { ShippingAgentOrgService } from '../services/shipping-agent-org.service';
import { CreatingShippingAgentOrgDto, ShippingAgentOrgDto } from '../models/shipping-agent-org.dto';
import { Router } from '@angular/router';

describe('OrgCreateComponent', () => {
  let component: OrgCreateComponent;
  let fixture: any;
  let svc: jasmine.SpyObj<ShippingAgentOrgService>;
  let router: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    const svcSpy = jasmine.createSpyObj('ShippingAgentOrgService', ['create']);
    const routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [FormsModule, ReactiveFormsModule, OrgCreateComponent],
      providers: [
        { provide: ShippingAgentOrgService, useValue: svcSpy },
        { provide: Router, useValue: routerSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(OrgCreateComponent);
    component = fixture.componentInstance;

    svc = TestBed.inject(ShippingAgentOrgService) as jasmine.SpyObj<ShippingAgentOrgService>;
    router = TestBed.inject(Router) as jasmine.SpyObj<Router>;

    // Default mock response
    const mockResponse: ShippingAgentOrgDto = {
      taxNumber: { entityID: '123456789' },
      name: { firstName: 'Oceanic', lastName: 'Shipping' },
      address: {
        street: 'Main St 12',
        city: 'Lisbon',
        postalCode: '1234-567',
        country: 'Portugal'
      }
    };
    svc.create.and.returnValue(of(mockResponse));

    fixture.detectChanges();
  });

  // -------------------------------------------------------------
  // BASIC CREATION
  // -------------------------------------------------------------
  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // -------------------------------------------------------------
  // INVALID FORM
  // -------------------------------------------------------------
  it('should not call create if form is invalid and should set error', () => {
    expect(component.form.invalid).toBeTrue();

    component.createOrg();

    expect(svc.create).not.toHaveBeenCalled();
    expect(component.error).toBe('Please fill in all fields correctly.');
    expect(component.loading).toBeFalse();
  });

  // -------------------------------------------------------------
  // VALID SUBMISSION
  // -------------------------------------------------------------
  it('should call service.create with correct payload when form is valid', () => {

    component.form.setValue({
      taxNumber: '123456789',
      name: 'Oceanic Shipping',
      street: 'Main St 12',
      city: 'Lisbon',
      postalCode: '1234-567',
      country: 'Portugal'
    });

    expect(component.form.valid).toBeTrue();

    component.createOrg();

    expect(svc.create).toHaveBeenCalledTimes(1);

    const dto: CreatingShippingAgentOrgDto = svc.create.calls.mostRecent().args[0];

    // tax number
    expect(dto.taxNumber.entityID).toBe('123456789');

    // name wrap
    expect(dto.name.firstName).toBe('Oceanic');
    expect(dto.name.lastName).toBe('Shipping');

    // address
    expect(dto.address.street).toBe('Main St 12');
    expect(dto.address.city).toBe('Lisbon');
    expect(dto.address.postalCode).toBe('1234-567');
    expect(dto.address.country).toBe('Portugal');
  });

  // -------------------------------------------------------------
  // SUCCESS NAVIGATION
  // -------------------------------------------------------------
  it('should navigate to /app/shipping-agents/orgs on successful creation', () => {

    component.form.setValue({
      taxNumber: '123456789',
      name: 'Oceanic Shipping',
      street: 'Main St 12',
      city: 'Lisbon',
      postalCode: '1234-567',
      country: 'Portugal'
    });

    component.createOrg();

    expect(router.navigate).toHaveBeenCalledWith(['/app/shipping-agents/orgs']);
    expect(component.loading).toBeFalse();
    expect(component.error).toBeNull();
  });

  // -------------------------------------------------------------
  // ERROR (BACKEND MESSAGE)
  // -------------------------------------------------------------
  it('should set error message when service.create fails with backend message', () => {
    svc.create.and.returnValue(
      throwError(() => ({ error: { message: 'Backend exploded' } }))
    );

    component.form.setValue({
      taxNumber: '123456789',
      name: 'Oceanic Shipping',
      street: 'Main St 12',
      city: 'Lisbon',
      postalCode: '1234-567',
      country: 'Portugal'
    });

    component.createOrg();

    expect(svc.create).toHaveBeenCalled();
    expect(component.loading).toBeFalse();
    expect(component.error).toBe('Backend exploded');
  });

  // -------------------------------------------------------------
  // ERROR (NO MESSAGE → DEFAULT)
  // -------------------------------------------------------------
  it('should fall back to default error message when backend has no message', () => {
    svc.create.and.returnValue(throwError(() => ({})));

    component.form.setValue({
      taxNumber: '123456789',
      name: 'Oceanic Shipping',
      street: 'Main St 12',
      city: 'Lisbon',
      postalCode: '1234-567',
      country: 'Portugal'
    });

    component.createOrg();

    expect(component.error).toBe('Request failed. Check API and proxy settings.');
  });

  // -------------------------------------------------------------
  // CANCEL
  // -------------------------------------------------------------
  it('cancelCreation should navigate back to /app/shipping-agents/orgs', () => {

    component.cancelCreation();

    expect(router.navigate).toHaveBeenCalledWith(['/app/shipping-agents/orgs']);
  });
});
