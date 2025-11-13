import { TestBed } from '@angular/core/testing';
import { ResourceService } from '../services/resource.service';
import { ResourceDeleteComponent } from './delete.component';
import { of } from 'rxjs';
import { Router } from '@angular/router';
import { ActivatedRoute } from '@angular/router';

describe('ResourceDeleteComponent', () => {
  let component: ResourceDeleteComponent;
  let resourceServiceStub: Partial<ResourceService>;
  let routerStub: Partial<Router>;

  beforeEach(() => {
    // @ts-ignore
    resourceServiceStub = { deactivate: jasmine.createSpy().and.returnValue(of({})) };
    routerStub = { navigate: jasmine.createSpy() };

    TestBed.configureTestingModule({
      imports: [],
      declarations: [ResourceDeleteComponent],
      providers: [
        { provide: ResourceService, useValue: resourceServiceStub },
        { provide: Router, useValue: routerStub },
        { provide: ActivatedRoute, useValue: { params: of({ id: 'R1' }) } },
      ],
    });

    component = TestBed.createComponent(ResourceDeleteComponent).componentInstance;
  });

  it('should delete resource and navigate back to resources list', () => {
    component.delete();
    expect(resourceServiceStub.delete).toHaveBeenCalledWith('R1');
    expect(routerStub.navigate).toHaveBeenCalledWith(['/resources']);
  });
});
