import { TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { of, throwError } from 'rxjs';

import { VesselTypeEditComponent } from './edit.component';
import { VesselTypeService } from '../services/vessel-type.service';
import { Router } from '@angular/router';
import { VesselTypeDto } from '../models/vessel-type.dto';

describe('VesselTypeEditComponent', () => {
  let component: VesselTypeEditComponent;
  let fixture: any;
  let svc: jasmine.SpyObj<VesselTypeService>;
  let router: jasmine.SpyObj<Router>;

  const existing: VesselTypeDto = {
    id: {
      firstName: 'Neo',
      lastName: 'Panamax'
    },
    description: 'Existing Neo Panamax vessel',
    dimension: {
      length: 300,
      width: 50,
      height: 60
    },
    maxCapacity: {
      capacity: 10000
    }
  };

  beforeEach(async () => {
    const svcSpy = jasmine.createSpyObj('VesselTypeService', [
      'getAll',
      'getById',
      'getByDescription',
      'create',
      'update',
      'delete'
    ]);

    const routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [ReactiveFormsModule, VesselTypeEditComponent],
      providers: [
        { provide: VesselTypeService, useValue: svcSpy },
        { provide: Router, useValue: routerSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(VesselTypeEditComponent);
    component = fixture.componentInstance;

    svc = TestBed.inject(VesselTypeService) as jasmine.SpyObj<VesselTypeService>;
    router = TestBed.inject(Router) as jasmine.SpyObj<Router>;

    // Default behavior: getById devolve um vessel type existente
    svc.getById.and.returnValue(of(existing));
    svc.update.and.returnValue(of(existing));

    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should not call service when form is invalid (missing id)', () => {
    // deixa o ID vazio (required)
    component.form.patchValue({
      id: '',
      description: '',
      length: null,
      width: null,
      height: null,
      capacity: null
    });

    component.updateVesselType();

    expect(component.error).toBe('Please fill in all fields correctly.');
    expect(svc.getById).not.toHaveBeenCalled();
    expect(svc.update).not.toHaveBeenCalled();
    expect(component.loading).toBeFalse();
  });

  it('should merge existing values and call update when form is valid', () => {
    // ID obrigatório e apenas length alterado; resto fica null
    component.form.patchValue({
      id: 'Neo Panamax',
      description: '',   // vai manter a description existente
      length: 400,       // override
      width: null,       // mantém 50
      height: null,      // mantém 60
      capacity: null     // mantém 10000
    });

    component.updateVesselType();

    expect(svc.getById).toHaveBeenCalledTimes(1);
    expect(svc.getById).toHaveBeenCalledWith('Neo Panamax');
    expect(svc.update).toHaveBeenCalledTimes(1);

    const dtoArg = svc.update.calls.mostRecent().args[0] as VesselTypeDto;

    // id deve ser o resultado de wrapName('Neo Panamax')
    expect(dtoArg.id.firstName).toBe('Neo');
    expect(dtoArg.id.lastName).toBe('Panamax');

    // description mantém a existente porque veio string vazia
    expect(dtoArg.description).toBe(existing.description);

    // dimensões: length override, width/height mantidas
    expect(dtoArg.dimension.length).toBe(400);
    expect(dtoArg.dimension.width).toBe(existing.dimension.width);
    expect(dtoArg.dimension.height).toBe(existing.dimension.height);

    // capacity mantida
    expect(dtoArg.maxCapacity.capacity).toBe(existing.maxCapacity.capacity);

    // navegação após sucesso
    expect(router.navigate).toHaveBeenCalledWith(['/app/vessel-types']);
    expect(component.loading).toBeFalse();
    expect(component.error).toBeNull();
  });

  it('should set error when update fails', () => {
    // form válido
    component.form.patchValue({
      id: 'Neo Panamax',
      description: 'Updated description',
      length: 350,
      width: 55,
      height: 65,
      capacity: 12000
    });

    svc.update.and.returnValue(
      throwError(() => ({ error: { message: 'Boom' } }))
    );

    component.updateVesselType();

    expect(svc.getById).toHaveBeenCalledTimes(1);
    expect(svc.update).toHaveBeenCalledTimes(1);
    expect(component.loading).toBeFalse();
    expect(component.error).toBe('Boom');
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
