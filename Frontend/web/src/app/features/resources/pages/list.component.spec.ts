import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ResourceService } from '../services/resource.service';
import { ListResourcesComponent } from './list.component';

describe('ListResourcesComponent', () => {
  let component: ListResourcesComponent;
  let resourceServiceStub: Partial<ResourceService>;

  beforeEach(() => {
    resourceServiceStub = { list: jasmine.createSpy().and.returnValue(of([{ id: 'R1', name: 'Resource 1', resourceType: 'Crane', active: true }])) };

    TestBed.configureTestingModule({
      imports: [],
      declarations: [ListResourcesComponent],
      providers: [{ provide: ResourceService, useValue: resourceServiceStub }],
    });

    component = TestBed.createComponent(ListResourcesComponent).componentInstance;
  });

  it('should load and display resources', () => {
    component.loadAll();
    expect(resourceServiceStub.list).toHaveBeenCalled();
    expect(component.items().length).toBe(1);
  });
});
