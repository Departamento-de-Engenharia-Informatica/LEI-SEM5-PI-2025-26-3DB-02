import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OrgListComponent } from './list.component';
import { ShippingAgentOrgService } from '../services/shipping-agent-org.service';
import { ShippingAgentOrgDto } from '../models/shipping-agent-org.dto';
import { of, throwError } from 'rxjs';

describe('OrgListComponent', () => {
  let component: OrgListComponent;
  let fixture: ComponentFixture<OrgListComponent>;
  let mockService: jasmine.SpyObj<ShippingAgentOrgService>;

  const sampleOrg: ShippingAgentOrgDto = {
    taxNumber: { entityID: '123456789' },
    name: { firstName: 'John', lastName: 'Doe' },
    address: {
      street: 'Main St',
      city: 'Lisbon',
      postalCode: '1234-567',
      country: 'Portugal'
    }
  };

  beforeEach(async () => {
    mockService = jasmine.createSpyObj('ShippingAgentOrgService', [
      'getAll',
      'getByTaxNumber',
      'getByName'
    ]);

    await TestBed.configureTestingModule({
      imports: [OrgListComponent],
      providers: [{ provide: ShippingAgentOrgService, useValue: mockService }]
    }).compileComponents();

    fixture = TestBed.createComponent(OrgListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  // -------------------------------------------------------------
  // CARD 1 — LIST ALL
  // -------------------------------------------------------------

  it('should load all organizations successfully', () => {
    mockService.getAll.and.returnValue(of([sampleOrg]));

    component.loadAll();

    expect(component.loadingAll()).toBeFalse();
    expect(component.errorAll()).toBeNull();
    expect(component.items()).toEqual([sampleOrg]);
  });

  it('should set errorAll on loadAll() failure', () => {
    mockService.getAll.and.returnValue(
      throwError(() => ({ error: { message: 'Server down' } }))
    );

    component.loadAll();

    expect(component.loadingAll()).toBeFalse();
    expect(component.errorAll()).toBe('Server down');
    expect(component.items()).toEqual([]);
  });

  // -------------------------------------------------------------
  // CARD 2 — GET BY TAX NUMBER
  // -------------------------------------------------------------

  it('should return error if tax number is empty', () => {
    component.taxNumberInput.set('');

    component.fetchByTaxNumber();

    expect(component.errorByTaxNumber()).toBe('Please provide a tax number.');
    expect(mockService.getByTaxNumber).not.toHaveBeenCalled();
  });

  it('should fetch by tax number successfully', () => {
    mockService.getByTaxNumber.and.returnValue(of(sampleOrg));
    component.taxNumberInput.set('123456789');

    component.fetchByTaxNumber();

    expect(component.loadingByTaxNumber()).toBeFalse();
    expect(component.errorByTaxNumber()).toBeNull();
    expect(component.resultByTaxNumber()).toEqual(sampleOrg);
  });

  it('should set errorByTaxNumber on failure', () => {
    mockService.getByTaxNumber.and.returnValue(
      throwError(() => ({ error: { message: 'Not found' } }))
    );
    component.taxNumberInput.set('123456789');

    component.fetchByTaxNumber();

    expect(component.loadingByTaxNumber()).toBeFalse();
    expect(component.errorByTaxNumber()).toBe('Not found');
    expect(component.resultByTaxNumber()).toBeNull();
  });

  // -------------------------------------------------------------
  // CARD 3 — GET BY NAME
  // -------------------------------------------------------------

  it('should return error if name is empty', () => {
    component.nameInput.set('');

    component.fetchByName();

    expect(component.errorByName()).toBe('Please provide a name.');
    expect(mockService.getByName).not.toHaveBeenCalled();
  });

  it('should fetch by name successfully', () => {
    mockService.getByName.and.returnValue(of(sampleOrg));
    component.nameInput.set('John Doe');

    component.fetchByName();

    expect(component.loadingByName()).toBeFalse();
    expect(component.errorByName()).toBeNull();
    expect(component.resultByName()).toEqual(sampleOrg);
  });

  it('should set errorByName on failure', () => {
    mockService.getByName.and.returnValue(
      throwError(() => ({ error: { message: 'No organization found.' } }))
    );
    component.nameInput.set('Nonexistent');

    component.fetchByName();

    expect(component.loadingByName()).toBeFalse();
    expect(component.errorByName()).toBe('No organization found.');
    expect(component.resultByName()).toBeNull();
  });

});
