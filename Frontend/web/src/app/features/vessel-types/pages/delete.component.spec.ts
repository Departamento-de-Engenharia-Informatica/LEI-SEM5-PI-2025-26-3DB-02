import { TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { of, throwError } from 'rxjs';

import { VesselTypeDeleteComponent } from './delete.component';
import { VesselTypeService } from '../services/vessel-type.service';
import { Router } from '@angular/router';
import { VesselTypeDto } from '../models/vessel-type.dto';

describe('VesselTypeDeleteComponent', () => {
  let component: VesselTypeDeleteComponent;
  let fixture: any;
  let svc: jasmine.SpyObj<VesselTypeService>;
  let router: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    const svcSpy = jasmine.createSpyObj('VesselTypeService', ['delete']);
    const routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [ReactiveFormsModule, VesselTypeDeleteComponent],
      providers: [
        { provide: VesselTypeService, useValue: svcSpy },
        { provide: Router, useValue: routerSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(VesselTypeDeleteComponent);
    component = fixture.componentInstance;

    svc = TestBed.inject(VesselTypeService) as jasmine.SpyObj<VesselTypeService>;
    router = TestBed.inject(Router) as jasmine.SpyObj<Router>;

    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // -------------------------------------------------------------
  // VALIDAÇÃO BÁSICA
  // -------------------------------------------------------------
  it('should not call delete if form is invalid', () => {
    component.form.patchValue({ id: '' }); // continua inválido

    component.deleteVesselType();

    expect(svc.delete).not.toHaveBeenCalled();
    expect(component.error).toBe('Please provide a valid Vessel ID.');
  });

  it('should not call delete if trimmed id is empty', () => {
    component.form.patchValue({ id: '   ' });

    component.deleteVesselType();

    expect(svc.delete).not.toHaveBeenCalled();
    expect(component.error).toBe('Please provide a valid Vessel ID.');
  });

  // -------------------------------------------------------------
  // CONFIRM CANCELADO
  // -------------------------------------------------------------
  it('should not delete if user cancels the confirmation dialog', () => {
    spyOn(window, 'confirm').and.returnValue(false);
    component.form.patchValue({ id: 'NeoPanamax' });

    component.deleteVesselType();

    expect(svc.delete).not.toHaveBeenCalled();
  });

  // -------------------------------------------------------------
  // SUCESSO
  // -------------------------------------------------------------
  it('should delete vessel type and navigate on success', () => {
    spyOn(window, 'confirm').and.returnValue(true);

    // ✅ devolvemos um VesselTypeDto "fake" para bater certo com o tipo
    const fakeDto: VesselTypeDto = {
      id: { firstName: 'Neo', lastName: 'Panamax' },
      description: 'Test type',
      dimension: { length: 1, width: 1, height: 1 },
      maxCapacity: { capacity: 1 }
    };

    svc.delete.and.returnValue(of(fakeDto));

    component.form.patchValue({ id: 'NeoPanamax' });

    component.deleteVesselType();

    expect(svc.delete).toHaveBeenCalledWith('NeoPanamax');
    expect(component.loading).toBeFalse();
    expect(component.success).toBeTrue();
    expect(component.error).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/app/vessel-types']);
  });

  // -------------------------------------------------------------
  // ERRO 404
  // -------------------------------------------------------------
  it('should show not found error on 404', () => {
    spyOn(window, 'confirm').and.returnValue(true);

    svc.delete.and.returnValue(
      throwError(() => ({ status: 404 }))
    );

    component.form.patchValue({ id: 'UnknownType' });

    component.deleteVesselType();

    expect(svc.delete).toHaveBeenCalledWith('UnknownType');
    expect(component.loading).toBeFalse();
    expect(component.success).toBeFalse();
    expect(component.error).toBe('Vessel type not found.');
  });

  // -------------------------------------------------------------
  // ERRO GENÉRICO
  // -------------------------------------------------------------
  it('should show generic error for other failures', () => {
    spyOn(window, 'confirm').and.returnValue(true);

    svc.delete.and.returnValue(
      throwError(() => ({ error: { message: 'Boom' } }))
    );

    component.form.patchValue({ id: 'NeoPanamax' });

    component.deleteVesselType();

    expect(svc.delete).toHaveBeenCalledWith('NeoPanamax');
    expect(component.loading).toBeFalse();
    expect(component.success).toBeFalse();
    expect(component.error).toBe('Boom');
  });

  // -------------------------------------------------------------
  // CANCELAR
  // -------------------------------------------------------------
  it('should navigate back on cancelDelete', () => {
    component.cancelDelete();
    expect(router.navigate).toHaveBeenCalledWith(['/app/vessel-types']);
  });
});
