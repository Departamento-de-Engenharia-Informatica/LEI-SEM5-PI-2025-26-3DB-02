import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { ActivatedRoute } from '@angular/router';

import { VesselVisitGetByIdComponent } from './get-by-id.component';
import { VesselVisitService } from '../services/vessel-visit.service';
import { Status, VesselVisitDto } from '../models/vessel-visit.dto';

describe('VesselVisitGetByIdComponent', () => {

  let component: VesselVisitGetByIdComponent;
  let fixture: any;
  let svc: jasmine.SpyObj<VesselVisitService>;

  const mockVisit: VesselVisitDto = {
    id: 'Visit-TEST-1',
    eta: '2025-01-01T10:00:00Z',
    etd: '2025-01-02T12:00:00Z',
    status: 'InProgress',
    dockId: { entityID: 'Dock-1' },
    representativeId: '900000001',
    vesselId: 1234567,
    justification: null,
    crewInfo: null,
    manifests: null
  };

  beforeEach(async () => {

    const svcSpy = jasmine.createSpyObj('VesselVisitService', ['getById']);

    await TestBed.configureTestingModule({
      imports: [VesselVisitGetByIdComponent],
      providers: [
        { provide: VesselVisitService, useValue: svcSpy },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: new Map() }
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(VesselVisitGetByIdComponent);
    component = fixture.componentInstance;
    svc = TestBed.inject(VesselVisitService) as jasmine.SpyObj<VesselVisitService>;
  });

  // ---------------------------------------------------------
  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // ---------------------------------------------------------
  it('should update idInput when onIdInput is called', () => {
    component.onIdInput('Visit-123');
    expect(component.idInput()).toBe('Visit-123');
  });

  // ---------------------------------------------------------
  it('should clear all state when clear() is called', () => {
    component.onIdInput('Visit-123');
    component.error.set('Some error');
    component.loading.set(true);
    component.result.set(mockVisit);

    component.clear();

    expect(component.idInput()).toBe('');
    expect(component.error()).toBeNull();
    expect(component.loading()).toBeFalse();
    expect(component.result()).toBeNull();
  });

  // ---------------------------------------------------------
  it('should fetch visit successfully', () => {
    svc.getById.and.returnValue(of(mockVisit));

    component.onIdInput('Visit-TEST-1');
    component.fetchById();

    expect(svc.getById).toHaveBeenCalledWith('Visit-TEST-1');
    expect(component.loading()).toBeFalse();
    expect(component.error()).toBeNull();

    const res = component.result();
    expect(res).not.toBeNull();
    expect(res?.id).toBe('Visit-TEST-1');
    expect(res?.dockId.entityID).toBe('Dock-1');
  });

  // ---------------------------------------------------------
  it('should handle error from service', () => {
    svc.getById.and.returnValue(
      throwError(() => ({ error: { message: 'Not found' } }))
    );

    component.onIdInput('Visit-ERR');
    component.fetchById();

    expect(svc.getById).toHaveBeenCalled();
    expect(component.loading()).toBeFalse();
    expect(component.result()).toBeNull();
    expect(component.error()).toBe('Not found');
  });

});
