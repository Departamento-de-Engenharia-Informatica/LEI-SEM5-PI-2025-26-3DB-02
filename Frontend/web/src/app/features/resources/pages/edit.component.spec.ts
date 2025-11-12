import { TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { ResourceService } from '../services/resource.service';
import { EditResourceComponent } from './edit.component';
import { of } from 'rxjs';
import { Router } from '@angular/router';
import { ActivatedRoute } from '@angular/router';

describe('EditResourceComponent', () => {
  let component: EditResourceComponent;
  let resourceServiceStub: Partial<ResourceService>;
  let routerStub: Partial<Router>;

  beforeEach(() => {
    resourceServiceStub = { getById: jasmine.createSpy().and.returnValue(of({ name: 'Resource 1', type: 'Crane', status: 'ACTIVE' })) };
    routerStub = { navigate: jasmine.createSpy() };

    TestBed.configureTestingModule({
      imports: [ReactiveFormsModule],
      declarations: [EditResourceComponent],
      providers: [
        { provide: ResourceService, useValue: resourceServiceStub },
        { provide: Router, useValue: routerStub },
        { provide: ActivatedRoute, useValue: { params: of({ id: 'R1' }) } },
      ],
    });

    component = TestBed.createComponent(EditResourceComponent).componentInstance;
  });

  it('should load resource data and navigate back after save', () => {
    component.submit();
    expect(resourceServiceStub.getById).toHaveBeenCalled();
    expect(routerStub.navigate).toHaveBeenCalledWith(['/resources']);
  });
});
