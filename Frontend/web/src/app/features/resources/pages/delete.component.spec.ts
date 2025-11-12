import { TestBed } from '@angular/core/testing';
import { ResourceService } from '../services/resource.service';
import { DeleteResourceComponent } from './delete.component';
import { of } from 'rxjs';
import { Router } from '@angular/router';
import { ActivatedRoute } from '@angular/router';

describe('DeleteResourceComponent', () => {
  let component: DeleteResourceComponent;
  let resourceServiceStub: Partial<ResourceService>;
  let routerStub: Partial<Router>;

  beforeEach(() => {
    resourceServiceStub = { deactivate: jasmine.createSpy().and.returnValue(of({})) };
    routerStub = { navigate: jasmine.createSpy() };

    TestBed.configureTestingModule({
      imports: [],
      declarations: [DeleteResourceComponent],
      providers: [
        { provide: ResourceService, useValue: resourceServiceStub },
        { provide: Router, useValue: routerStub },
        { provide: ActivatedRoute, useValue: { params: of({ id: 'R1' }) } },
      ],
    });

    component = TestBed.createComponent(DeleteResourceComponent).componentInstance;
  });

  it('should delete resource and navigate back to resources list', () => {
    component.delete();
    expect(resourceServiceStub.deactivate).toHaveBeenCalledWith('R1');
    expect(routerStub.navigate).toHaveBeenCalledWith(['/resources']);
  });
});
