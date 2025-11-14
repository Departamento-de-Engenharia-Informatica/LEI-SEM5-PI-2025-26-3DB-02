import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ResourceService } from '../services/resource.service';
import {ResourceListComponent} from './list.component';

describe('ResourceListComponent', () => {
  let component: ResourceListComponent;
  let resourceServiceStub: Partial<ResourceService>;

  beforeEach(() => {
    resourceServiceStub = { list: jasmine.createSpy().and.returnValue(of([{ id: 'R1', name: 'Resource 1', resourceType: 'Crane', active: true }])) };

    TestBed.configureTestingModule({
      imports: [],
      declarations: [ResourceListComponent],
      providers: [{ provide: ResourceService, useValue: resourceServiceStub }],
    });

    component = TestBed.createComponent(ResourceListComponent).componentInstance;
  });

  it('should load and display resources', () => {
    component.loadAll();
    expect(resourceServiceStub.list).toHaveBeenCalled();
    expect(component.items().length).toBe(1);
  });
});
