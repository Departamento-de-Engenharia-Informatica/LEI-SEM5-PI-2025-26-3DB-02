import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RepListComponent } from './list.component';
import { ShippingAgentRepService } from '../services/shipping-agent-rep.service';
import { ShippingAgentRepDto } from '../models/shipping-agent-rep.dto';
import { of, throwError } from 'rxjs';
import { RouterTestingModule } from '@angular/router/testing';

describe('RepListComponent', () => {

  let component: RepListComponent;
  let fixture: ComponentFixture<RepListComponent>;

  // ------------- Correctly typed spies (fixes TS2345) -------------
  let mockService: {
    getAll: jasmine.Spy<() => any>;
    getByCitizenId: jasmine.Spy<(id: string) => any>;
    getByOrg: jasmine.Spy<(org: string) => any>;
    getByName: jasmine.Spy<(name: string) => any>;
  };

  const rep: ShippingAgentRepDto = {
    citizenId: '900000001',
    name: { firstName: 'Alice', lastName: 'Ever' },
    nationality: 'PT',
    org: { entityID: '123456789' },
    scalingRequest: {
      id: 'SR01',
      status: 'Pending',
      description: 'Some req'
    }
  };

  beforeEach(async () => {

    mockService = {
      getAll: jasmine.createSpy('getAll'),
      getByCitizenId: jasmine.createSpy('getByCitizenId'),
      getByOrg: jasmine.createSpy('getByOrg'),
      getByName: jasmine.createSpy('getByName')
    };

    await TestBed.configureTestingModule({
      imports: [RepListComponent, RouterTestingModule],
      providers: [
        { provide: ShippingAgentRepService, useValue: mockService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(RepListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  // ------------------------------------------------------------------
  // LIST ALL
  // ------------------------------------------------------------------

  it('should load all reps successfully', () => {
    mockService.getAll.and.returnValue(of([rep]));

    component.loadAll();

    expect(component.loadingAll()).toBeFalse();
    expect(component.reps()).toEqual([rep]);
    expect(component.errorAll()).toBeNull();
  });

  it('should set errorAll on failure', () => {
    mockService.getAll.and.returnValue(
      throwError(() => ({ error: { message: 'Server down' } }))
    );

    component.loadAll();

    expect(component.loadingAll()).toBeFalse();
    expect(component.errorAll()).toBe('Server down');
  });

  // ------------------------------------------------------------------
  // FIND BY CITIZEN ID
  // ------------------------------------------------------------------

  it('should require citizen ID before fetching', () => {
    component.citizenInput.set('');
    component.fetchByCitizenId();

    expect(component.errorCitizen()).toBe('Enter Citizen ID');
    expect(mockService.getByCitizenId).not.toHaveBeenCalled();
  });

  it('should fetch by citizenId successfully', () => {
    mockService.getByCitizenId.and.returnValue(of(rep));
    component.citizenInput.set('900000001');

    component.fetchByCitizenId();

    expect(component.repByCitizen()).toEqual(rep);
    expect(component.errorCitizen()).toBeNull();
  });

  it('should set error on getByCitizenId failure', () => {
    mockService.getByCitizenId.and.returnValue(
      throwError(() => ({ error: { message: 'Not found' } }))
    );

    component.citizenInput.set('900000001');
    component.fetchByCitizenId();

    expect(component.errorCitizen()).toBe('Not found');
    expect(component.repByCitizen()).toBeNull();
  });

  // ------------------------------------------------------------------
  // FIND BY ORG
  // ------------------------------------------------------------------

  it('should require org ID before fetching', () => {
    component.orgInput.set('');
    component.fetchByOrg();

    expect(component.errorOrg()).toBe('Enter organization tax number');
    expect(mockService.getByOrg).not.toHaveBeenCalled();
  });

  it('should fetch reps by organization', () => {
    mockService.getByOrg.and.returnValue(of([rep]));
    component.orgInput.set('123456789');

    component.fetchByOrg();

    expect(component.repsByOrg()).toEqual([rep]);
    expect(component.errorOrg()).toBeNull();
  });

  it('should set error on getByOrg failure', () => {
    mockService.getByOrg.and.returnValue(
      throwError(() => ({ error: { message: 'Org not found' } }))
    );

    component.orgInput.set('123456789');
    component.fetchByOrg();

    expect(component.errorOrg()).toBe('Org not found');
    expect(component.repsByOrg()).toEqual([]);
  });

  // ------------------------------------------------------------------
  // FIND BY NAME
  // ------------------------------------------------------------------

  it('should require a name before searching', () => {
    component.nameInput.set('');
    component.fetchByName();

    expect(component.errorName()).toBe('Enter a name');
    expect(mockService.getByName).not.toHaveBeenCalled();
  });

  it('should fetch reps by name successfully', () => {
    mockService.getByName.and.returnValue(of([rep]));
    component.nameInput.set('Alice');

    component.fetchByName();

    expect(component.repsByName()).toEqual([rep]);
    expect(component.errorName()).toBeNull();
  });

  it('should set error on getByName failure', () => {
    mockService.getByName.and.returnValue(
      throwError(() => ({ error: { message: 'No matches found.' } }))
    );

    component.nameInput.set('Alice');
    component.fetchByName();

    expect(component.errorName()).toBe('No matches found.');
    expect(component.repsByName().length).toBe(0);
  });

});
