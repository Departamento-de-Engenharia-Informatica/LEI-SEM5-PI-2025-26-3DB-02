import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { of } from 'rxjs';

import { ResourceEditComponent } from './edit.component';
import { ResourceService } from '../services/resource.service';

describe('ResourceEditComponent', () => {
  let component: ResourceEditComponent;
  let fixture: ComponentFixture<ResourceEditComponent>;
  let svc: jasmine.SpyObj<ResourceService>;

  beforeEach(async () => {
    svc = jasmine.createSpyObj<ResourceService>('ResourceService', [
      'list',
      'getById',
      'edit',
      'search',
      'delete',
      'setAvailability',
      'addQualification',
      'removeQualification',
      'addDock',
      'removeDock'
    ]);

    // devolve observables "seguros" por omissão
    svc.list.and.returnValue(of([]));
    svc.getById.and.returnValue(of({} as any));
    svc.edit.and.returnValue(of({} as any));

    await TestBed.configureTestingModule({
      imports: [
        ResourceEditComponent,
        RouterTestingModule,
        HttpClientTestingModule,
        ReactiveFormsModule
      ],
      providers: [{ provide: ResourceService, useValue: svc }]
    }).compileComponents();

    fixture = TestBed.createComponent(ResourceEditComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and start with invalid form', () => {
    expect(component).toBeTruthy();
    expect(component.form.valid).toBeFalse();
  });

  it('should NOT call edit if no resource is selected', async () => {
    // garantir que não há resourceId
    (component as any).resourceId = null;

    component.form.patchValue({
      id: '',
      name: 'Whatever',
      resourceType: 'RTG',
      availabilityType: 'ACTIVE',
      windowKind: 'Maintenance'
    } as any);

    await component.submit();

    expect(svc.edit).not.toHaveBeenCalled();
    expect(component.errorMessage).toBe('Select a resource first.');
  });

  it('should call edit() with mapped body when form is valid and changed', async () => {
    // Simular recurso já selecionado
    (component as any).resourceId = 'RES-RTG-001';

    component.form.patchValue({
      id: 'RES-RTG-001',
      name: 'RTG Crane 1',
      resourceType: 'RTG',
      availabilityType: 'ACTIVE',
      setupTime: 10,
      setupDescription: 'Test setup',
      containersPerHour: 30,
      containersPerTrip: 10,
      avgSpeedKmPerHour: 15,
      windowStart: '',
      windowEnd: '',
      windowReason: '',
      windowKind: 'Maintenance',
      qualifications: []
    } as any);

    expect(component.form.valid).toBeTrue();

    await component.submit();

    expect(svc.edit).toHaveBeenCalled();

    const [idArg, bodyArgRaw] = svc.edit.calls.mostRecent().args;
    const bodyArg: any = bodyArgRaw;

    expect(idArg).toBe('RES-RTG-001');
    expect(bodyArg.Id).toBe('RES-RTG-001');
    expect(bodyArg.id).toBe('RES-RTG-001');
    expect(bodyArg.name).toBe('RTG Crane 1');
    expect(bodyArg.resourceType).toBe('RTG');
    expect(bodyArg.availability).toBe('Active'); // mapeado de ACTIVE

    expect(bodyArg.setupMinutes).toBe(10);
    expect(bodyArg.setupDescription).toBe('Test setup');
    expect(bodyArg.containersPerHour).toBe(30);
    expect(bodyArg.containersPerTrip).toBe(10);
    expect(bodyArg.avgSpeedKmPerHour).toBe(15);

    // como está ACTIVE, a janela não deve ser enviada
    expect(bodyArg.unavailStartUtc).toBeNull();
    expect(bodyArg.unavailEndUtc).toBeNull();
    expect(bodyArg.unavailReason).toBeNull();
  });

  it('should NOT call edit and set window error when end <= start', async () => {
    (component as any).resourceId = 'RES-RTG-001';

    const start = '2025-10-29T10:00';
    const end = '2025-10-29T10:00'; // igual -> inválido

    component.form.patchValue({
      id: 'RES-RTG-001',
      name: 'RTG Crane 1',
      resourceType: 'RTG',
      availabilityType: 'INACTIVE',
      setupTime: 5,
      windowStart: start,
      windowEnd: end,
      windowKind: 'Maintenance'
    } as any);

    await component.submit();

    expect(svc.edit).not.toHaveBeenCalled();
    expect(component.errorMessage)
      .toBe('Unavailability end date/time must be after the start date/time.');
  });
});
