import { TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { CreateResourceComponent } from './create.component';
import { ResourceService } from '../services/resource.service';
import { of } from 'rxjs';

describe('CreateResourceComponent', () => {
  let component: CreateResourceComponent;
  let resourceServiceStub: Partial<ResourceService>;

  beforeEach(() => {
    resourceServiceStub = { create: jasmine.createSpy().and.returnValue(of({})) };

    TestBed.configureTestingModule({
      imports: [ReactiveFormsModule],
      declarations: [CreateResourceComponent],
      providers: [
        { provide: ResourceService, useValue: resourceServiceStub },
      ],
    });

    component = TestBed.createComponent(CreateResourceComponent).componentInstance;
  });

  it('should submit form and create resource', () => {
    component.form.setValue({
      name: 'New Resource',
      type: 'Crane',
      status: 'ACTIVE',
      setupTime: 30,
      capacity: { containersPerHour: 20 },
      qualifications: ['Q1'],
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
