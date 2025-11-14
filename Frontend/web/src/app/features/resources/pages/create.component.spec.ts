import { TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { ResourceCreateComponent } from './create.component';
import { ResourceService } from '../services/resource.service';
import { of } from 'rxjs';

describe('CreateResourceComponent', () => {
  let component: ResourceCreateComponent;
  let resourceServiceStub: Partial<ResourceService>;

  beforeEach(() => {
    resourceServiceStub = { create: jasmine.createSpy().and.returnValue(of({})) };

    TestBed.configureTestingModule({
      imports: [ReactiveFormsModule],
      declarations: [ResourceCreateComponent],
      providers: [
        { provide: ResourceService, useValue: resourceServiceStub },
      ],
    });

    component = TestBed.createComponent(ResourceCreateComponent).componentInstance;
  });

  it('should submit form and create resource', () => {
    component.form.setValue({
      id: 'New',
      name: 'New Resource',
      resourceType: 'Crane',
      availabilityType: 'ACTIVE',
      setupTime: null,
      containersPerHour: null,
      containersPerTrip: null,
      avgSpeedKmPerHour: null,
      unavailabilityWindow: null,
    });

    component.submit();

    expect(resourceServiceStub.create).toHaveBeenCalledWith({
      name: 'New Resource',
      type: 'Crane',
      status: 'ACTIVE',
      setupTime: 30,
      capacity: { containersPerHour: 20 },
      qualifications: ['Q1'],
    });
  });
});
