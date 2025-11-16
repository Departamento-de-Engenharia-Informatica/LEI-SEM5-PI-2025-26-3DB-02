import { TestBed, ComponentFixture } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { of } from 'rxjs';

import { ResourceCreateComponent } from './create.component';
import { ResourceService } from '../services/resource.service';
import { ResourceDTO } from '../models/resource.dto';

describe('ResourceCreateComponent', () => {
  let component: ResourceCreateComponent;
  let fixture: ComponentFixture<ResourceCreateComponent>;
  let svc: jasmine.SpyObj<ResourceService>;

  const fakeResource: ResourceDTO = {
    id: 'RES-STS-001',
    name: 'Test Crane',
    active: true,
    availabilityType: 'ACTIVE',
    resourceType: 'Container Crane',
    setupTime: 10,
    setupDescription: 'Test setup',
    capacity: {
      containersPerHour: 30,
      containersPerTrip: 10,
      avgSpeedKmPerHour: 15
    },
    unavailabilityWindow: null,
    qualifications: [{ id: 'Q-RTG-OP', description: 'RTG Operator' }],
    dockId: null
  };

  beforeEach(async () => {
    svc = jasmine.createSpyObj<ResourceService>('ResourceService', ['create']);

    spyOn(window, 'alert').and.stub(); // não abrir popups nos testes

    await TestBed.configureTestingModule({
      imports: [
        ResourceCreateComponent,
        RouterTestingModule,
        HttpClientTestingModule,
        ReactiveFormsModule
      ],
      providers: [{ provide: ResourceService, useValue: svc }]
    }).compileComponents();

    fixture = TestBed.createComponent(ResourceCreateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create component and have invalid form on load', () => {
    expect(component).toBeTruthy();
    expect(component.form.valid).toBeFalse();
  });

  it('should call service.create() when form is valid and submit() is called', () => {
    // create devolve um Observable<ResourceDTO> válido
    svc.create.and.returnValue(of(fakeResource));

    component.form.setValue({
      name: 'Test Crane',
      resourceType: 'Container Crane',
      availabilityType: 'ACTIVE',
      setupTime: 10,
      setupDescription: 'Test setup',
      containersPerHour: 30,
      containersPerTrip: 10,
      avgSpeedKmPerHour: 15,
      dockId: 'D1',
      qualifications: ['Q-RTG-OP'],
      windowStart: '',
      windowEnd: '',
      windowReason: '',
      windowKind: 'Maintenance'
    } as any);   // <-- cast para any resolve o TS2322

    expect(component.form.valid).toBeTrue();

    component.submit();

    expect(svc.create).toHaveBeenCalled();
    const bodyArg = svc.create.calls.mostRecent().args[0];

    expect(bodyArg.name).toBe('Test Crane');
    expect(bodyArg.resourceType).toBe('Container Crane');
    expect(bodyArg.qualifications?.length).toBe(1);
  });

  it('should NOT call service.create() if form is invalid', () => {
    component.form.setValue({
      name: '',
      resourceType: '',
      availabilityType: 'ACTIVE',
      setupTime: null,
      setupDescription: '',
      containersPerHour: null,
      containersPerTrip: null,
      avgSpeedKmPerHour: null,
      dockId: '',
      qualifications: [],
      windowStart: '',
      windowEnd: '',
      windowReason: '',
      windowKind: 'Maintenance'
    } as any);

    expect(component.form.valid).toBeFalse();

    component.submit();

    expect(svc.create).not.toHaveBeenCalled();
  });
});
