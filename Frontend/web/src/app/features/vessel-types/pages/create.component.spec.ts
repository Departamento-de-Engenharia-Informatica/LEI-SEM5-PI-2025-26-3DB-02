import { TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { of, throwError } from 'rxjs';

import { VesselTypeCreateComponent } from './create.component';
import { VesselTypeService } from '../services/vessel-type.service';
import { CreatingVesselTypeDto, VesselTypeDto } from '../models/vessel-type.dto';
import { Router } from '@angular/router';

describe('VesselTypeCreateComponent', () => {
  let component: VesselTypeCreateComponent;
  let fixture: any;
  let svc: jasmine.SpyObj<VesselTypeService>;
  let router: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    const svcSpy = jasmine.createSpyObj<VesselTypeService>('VesselTypeService', ['create']);
    const routerSpy = jasmine.createSpyObj<Router>('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [FormsModule, ReactiveFormsModule, VesselTypeCreateComponent],
      providers: [
        { provide: VesselTypeService, useValue: svcSpy },
        { provide: Router, useValue: routerSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(VesselTypeCreateComponent);
    component = fixture.componentInstance;
    svc = TestBed.inject(VesselTypeService) as jasmine.SpyObj<VesselTypeService>;
    router = TestBed.inject(Router) as jasmine.SpyObj<Router>;

    // default mock for create
    const mockResponse: VesselTypeDto = {
      id: { firstName: 'NewPanamax', lastName: 'Neo' },
      description: 'New Panamax container vessel',
      dimension: { length: 366, width: 49, height: 70 },
      maxCapacity: { capacity: 14000 }
    };
    svc.create.and.returnValue(of(mockResponse));

    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should not call service.create if form is invalid and should set error message', () => {
    // form está inválido por defeito (id vazio, description vazia, números = 0)
    expect(component.form.invalid).toBeTrue();

    component.createVesselType();

    expect(svc.create).not.toHaveBeenCalled();
    expect(component.error).toBe('Please fill in all fields correctly.');
    expect(component.loading).toBeFalse();
  });

  it('should call service.create with correct payload when form is valid', () => {
    component.form.setValue({
      id: 'NewPanamax Neo',
      description: 'New Panamax container vessel',
      length: 366,
      width: 49,
      height: 70,
      capacity: 14000
    });

    expect(component.form.valid).toBeTrue();

    component.createVesselType();

    expect(svc.create).toHaveBeenCalledTimes(1);

    const arg: CreatingVesselTypeDto = svc.create.calls.mostRecent().args[0];

    // Verificar que wrapName foi aplicado ao id
    expect(arg.id.firstName).toBe('NewPanamax');
    expect(arg.id.lastName).toBe('Neo');

    expect(arg.description).toBe('New Panamax container vessel');
    expect(arg.dimension.length).toBe(366);
    expect(arg.dimension.width).toBe(49);
    expect(arg.dimension.height).toBe(70);
    expect(arg.maxCapacity.capacity).toBe(14000);
  });

  it('should navigate to /app/vessel-types on successful creation', () => {
    component.form.setValue({
      id: 'NewPanamax Neo',
      description: 'New Panamax container vessel',
      length: 366,
      width: 49,
      height: 70,
      capacity: 14000
    });

    component.createVesselType();

    expect(router.navigate).toHaveBeenCalledWith(['/app/vessel-types']);
    expect(component.loading).toBeFalse();
    expect(component.error).toBeNull();
  });

  it('should set error message when service.create fails', () => {
    svc.create.and.returnValue(
      throwError(() => ({ error: { message: 'Backend exploded' } }))
    );

    component.form.setValue({
      id: 'NewPanamax Neo',
      description: 'New Panamax container vessel',
      length: 366,
      width: 49,
      height: 70,
      capacity: 14000
    });

    component.createVesselType();

    expect(svc.create).toHaveBeenCalled();
    expect(component.loading).toBeFalse();
    expect(component.error).toBe('Backend exploded');
  });

  it('readError should fall back to default message when error has no message', () => {
    // força erro sem error.message
    svc.create.and.returnValue(
      throwError(() => ({}))
    );

    component.form.setValue({
      id: 'NewPanamax Neo',
      description: 'New Panamax container vessel',
      length: 366,
      width: 49,
      height: 70,
      capacity: 14000
    });

    component.createVesselType();

    expect(component.error).toBe('Request failed. Check API and proxy settings.');
  });

  it('cancelCreation should navigate back to /app/vessel-types', () => {
    component.cancelCreation();

    expect(router.navigate).toHaveBeenCalledWith(['/app/vessel-types']);
  });
});
