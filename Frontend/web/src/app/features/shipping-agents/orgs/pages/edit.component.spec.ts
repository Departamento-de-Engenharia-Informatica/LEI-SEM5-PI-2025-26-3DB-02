import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OrgEditComponent } from './edit.component';
import { ShippingAgentOrgService } from '../services/shipping-agent-org.service';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ShippingAgentOrgDto } from '../models/shipping-agent-org.dto';

describe('OrgEditComponent', () => {
  let component: OrgEditComponent;
  let fixture: ComponentFixture<OrgEditComponent>;
  let mockService: jasmine.SpyObj<ShippingAgentOrgService>;
  let mockRouter: jasmine.SpyObj<Router>;

  const existingOrg: ShippingAgentOrgDto = {
    taxNumber: { entityID: '123456789' },
    name: { firstName: 'Original', lastName: 'Name' },
    address: {
      street: 'Old Street',
      city: 'Old City',
      postalCode: '0000-000',
      country: 'Old Country'
    }
  };

  beforeEach(async () => {
    mockService = jasmine.createSpyObj('ShippingAgentOrgService', [
      'getByTaxNumber',
      'update'
    ]);

    mockRouter = jasmine.createSpyObj('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [OrgEditComponent],
      providers: [
        { provide: ShippingAgentOrgService, useValue: mockService },
        { provide: Router, useValue: mockRouter }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(OrgEditComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  // --------------------------------------------------------------

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // --------------------------------------------------------------

  it('should set error if form is invalid and not call service', () => {
    component.form.controls['taxNumber'].setValue('123'); // invalid (not 9 digits)

    component.updateOrg();

    expect(component.error).toBe('Please provide a valid tax number.');
    expect(mockService.getByTaxNumber).not.toHaveBeenCalled();
    expect(mockService.update).not.toHaveBeenCalled();
  });

  // --------------------------------------------------------------

  it('should call getByTaxNumber with the tax number from form', () => {
    mockService.getByTaxNumber.and.returnValue(of(existingOrg));
    mockService.update.and.returnValue(of(existingOrg));

    component.form.controls['taxNumber'].setValue('123456789');

    component.updateOrg();

    expect(mockService.getByTaxNumber).toHaveBeenCalledWith('123456789');
  });

  // --------------------------------------------------------------

  it('should build DTO merging existing data and updated fields, then call update', () => {
    mockService.getByTaxNumber.and.returnValue(of(existingOrg));
    mockService.update.and.returnValue(of(existingOrg));

    component.form.controls['taxNumber'].setValue('123456789');
    component.form.controls['name'].setValue('New Name');   // will be wrapped by wrapName
    component.form.controls['city'].setValue('New City');   // override only city

    component.updateOrg();

    expect(mockService.update).toHaveBeenCalled();

    const dtoSent: ShippingAgentOrgDto = mockService.update.calls.mostRecent().args[0];

    // taxNumber should remain from existing
    expect(dtoSent.taxNumber.entityID).toBe('123456789');

    // name should be wrapped from "New Name" -> { firstName: "New", lastName: "Name" }
    expect(dtoSent.name.firstName).toBe('New');
    expect(dtoSent.name.lastName).toBe('Name');

    // city updated, other address fields stay from existing
    expect(dtoSent.address.city).toBe('New City');
    expect(dtoSent.address.street).toBe('Old Street');
    expect(dtoSent.address.postalCode).toBe('0000-000');
    expect(dtoSent.address.country).toBe('Old Country');
  });

  // --------------------------------------------------------------

  it('should not call update if getByTaxNumber returns null', () => {
    mockService.getByTaxNumber.and.returnValue(
      of({
        taxNumber: { entityID: '123456789' },
        name: { firstName: '', lastName: '' },
        address: { street: '', city: '', postalCode: '', country: '' }
      })
    );

    component.form.controls['taxNumber'].setValue('123456789');

    component.updateOrg();

    expect(mockService.update).not.toHaveBeenCalled();
  });

  // --------------------------------------------------------------

  it('should set success message and navigate after success', (done) => {
    mockService.getByTaxNumber.and.returnValue(of(existingOrg));
    mockService.update.and.returnValue(of(existingOrg));

    component.form.controls['taxNumber'].setValue('123456789');

    component.updateOrg();

    expect(component.loading).toBeFalse();
    expect(component.success).toBe('Organization updated successfully!');

    setTimeout(() => {
      expect(mockRouter.navigate).toHaveBeenCalledWith(['/app/shipping-agent/orgs']);
      done();
    }, 1300);
  });

  // --------------------------------------------------------------

  it('should set error message when update fails', () => {
    mockService.getByTaxNumber.and.returnValue(of(existingOrg));
    mockService.update.and.returnValue(
      throwError(() => ({ error: { message: 'Update failed' } }))
    );

    component.form.controls['taxNumber'].setValue('123456789');

    component.updateOrg();

    expect(component.loading).toBeFalse();
    expect(component.error).toBe('Update failed');
  });

  // --------------------------------------------------------------

  it('should navigate away on cancelEdit()', () => {
    component.cancelEdit();

    expect(mockRouter.navigate).toHaveBeenCalledWith(['/app/shipping-agent/orgs']);
  });

});
