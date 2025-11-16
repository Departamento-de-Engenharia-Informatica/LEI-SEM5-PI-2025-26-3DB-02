import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Router } from '@angular/router';

import { ResourceDeleteComponent } from './delete.component';
import { ResourceService } from '../services/resource.service';
import { ResourceDTO } from '../models/resource.dto';

describe('ResourceDeleteComponent', () => {
  let confirmSpy: jasmine.Spy;

  const mockResources: ResourceDTO[] = [
    {
      id: 'RES-CRANE-001',
      name: 'STS Crane 1',
      active: true,
      availabilityType: 'ACTIVE',
      resourceType: 'STS_Crane',
      setupTime: 15,
      setupDescription: 'Warm-up sequence',
      capacity: {
        containersPerHour: 35,
        containersPerTrip: null,
        avgSpeedKmPerHour: null
      },
      unavailabilityWindow: null,
      qualifications: [],
      dockId: 'Dock-FDR-1'
    }
  ];

  beforeEach(() => {
    confirmSpy = spyOn(window, 'confirm');
  });

  it('should load resources, delete and navigate when confirmed', () => {
    confirmSpy.and.returnValue(true);

    const svcStub = {
      list: jasmine.createSpy().and.returnValue(of(mockResources)),
      delete: jasmine.createSpy().and.returnValue(of(void 0))
    };
    const routerStub = { navigate: jasmine.createSpy() };

    TestBed.configureTestingModule({
      imports: [ResourceDeleteComponent],
      providers: [
        { provide: ResourceService, useValue: svcStub },
        { provide: Router, useValue: routerStub }
      ]
    });

    const fixture = TestBed.createComponent(ResourceDeleteComponent);
    const c = fixture.componentInstance;

    // list() é chamado no construtor → resources preenchidos
    expect(svcStub.list).toHaveBeenCalled();
    expect(c.resources.length).toBe(1);
    expect(c.resources[0].id).toBe('RES-CRANE-001');

    c.form.setValue({ id: 'RES-CRANE-001' });
    c.submit();

    expect(confirmSpy).toHaveBeenCalled();
    expect(svcStub.delete).toHaveBeenCalledWith('RES-CRANE-001');
    expect(routerStub.navigate).toHaveBeenCalledWith(['/app/resources']);
  });

  it('should NOT delete or navigate when user cancels', () => {
    confirmSpy.and.returnValue(false);

    const svcStub = {
      list: jasmine.createSpy().and.returnValue(of(mockResources)),
      delete: jasmine.createSpy()
    };
    const routerStub = { navigate: jasmine.createSpy() };

    TestBed.configureTestingModule({
      imports: [ResourceDeleteComponent],
      providers: [
        { provide: ResourceService, useValue: svcStub },
        { provide: Router, useValue: routerStub }
      ]
    });

    const fixture = TestBed.createComponent(ResourceDeleteComponent);
    const c = fixture.componentInstance;

    expect(svcStub.list).toHaveBeenCalled();

    c.form.setValue({ id: 'RES-CRANE-001' });
    c.submit();

    expect(confirmSpy).toHaveBeenCalled();
    expect(svcStub.delete).not.toHaveBeenCalled();
    expect(routerStub.navigate).not.toHaveBeenCalled();
  });
});
