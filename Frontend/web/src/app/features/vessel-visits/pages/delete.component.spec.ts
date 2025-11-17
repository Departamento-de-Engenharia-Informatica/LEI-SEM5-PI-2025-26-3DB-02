import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { CommonModule } from '@angular/common';
import { VesselVisitDeleteComponent } from './delete.component';
import { VesselVisitService } from '../services/vessel-visit.service';
import { Status, VesselVisitDto } from '../models/vessel-visit.dto';

describe('VesselVisitDeleteComponent', () => {
  let component: VesselVisitDeleteComponent;
  let fixture: any;
  let visitSvc: jasmine.SpyObj<VesselVisitService>;

  const mockVisits: VesselVisitDto[] = [
    {
      id: 'Visit-INPROG',
      eta: '2026-01-31T18:54:00Z',
      etd: '2026-02-03T18:55:00Z',
      status: 'InProgress' as Status,
      dockId: { entityID: 'Dock-1' },
      representativeId: '900000001',
      vesselId: 1122336,
      justification: null,
      crewInfo: null,
      manifests: null
    },
    {
      id: 'Visit-SUBMITTED',
      eta: '2026-01-20T08:00:00Z',
      etd: '2026-01-21T08:00:00Z',
      status: 'Submitted' as Status,
      dockId: { entityID: 'Dock-2' },
      representativeId: '900000002',
      vesselId: 9988776,
      justification: null,
      crewInfo: null,
      manifests: null
    },
    {
      id: 'Visit-APPROVED',
      eta: '2026-02-10T08:00:00Z',
      etd: '2026-02-11T08:00:00Z',
      status: 'Approved' as Status,
      dockId: { entityID: 'Dock-3' },
      representativeId: '900000003',
      vesselId: 4455667,
      justification: null,
      crewInfo: null,
      manifests: null
    }
  ];

  beforeEach(async () => {
    visitSvc = jasmine.createSpyObj('VesselVisitService', [
      'getAll',
      'getById',
      'delete'
    ]);

    visitSvc.getAll.and.returnValue(of(mockVisits));
    visitSvc.getById.and.returnValue(of(mockVisits[0]));
    visitSvc.delete.and.returnValue(of({}));

    await TestBed.configureTestingModule({
      imports: [CommonModule, VesselVisitDeleteComponent],
      providers: [{ provide: VesselVisitService, useValue: visitSvc }]
    }).compileComponents();

    fixture = TestBed.createComponent(VesselVisitDeleteComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load all visits on init (no status filter)', () => {
    expect(visitSvc.getAll).toHaveBeenCalled();
    expect(component.visitsDeletable().length).toBe(3);
    const statuses = component.visitsDeletable().map(v => v.status as Status);
    expect(statuses).toEqual(['InProgress', 'Submitted', 'Approved']);
  });

  it('should select a visit and load its details', () => {
    component.onSelectVisit('Visit-INPROG');

    expect(component.selectedVisitId()).toBe('Visit-INPROG');
    expect(visitSvc.getById).toHaveBeenCalledWith('Visit-INPROG');
    expect(component.visit()).not.toBeNull();
    expect(component.visit()!.id).toBe('Visit-INPROG');
  });

  it('should call service.delete when deleteVisit is confirmed', () => {
    spyOn(window, 'confirm').and.returnValue(true);

    component.onSelectVisit('Visit-INPROG');
    component.deleteVisit();

    expect(window.confirm).toHaveBeenCalled();
    expect(visitSvc.delete).toHaveBeenCalledTimes(1);
    expect(visitSvc.delete).toHaveBeenCalledWith('Visit-INPROG');

    // deve remover da lista
    expect(
      component.visitsDeletable().find(v => v.id === 'Visit-INPROG')
    ).toBeUndefined();
  });

  it('should not call delete if user cancels confirm dialog', () => {
    spyOn(window, 'confirm').and.returnValue(false);

    component.onSelectVisit('Visit-INPROG');
    component.deleteVisit();

    expect(visitSvc.delete).not.toHaveBeenCalled();
  });

  it('should not call delete if no visit selected', () => {
    spyOn(window, 'confirm').and.returnValue(true);

    component.selectedVisitId.set('');
    component.deleteVisit();

    expect(visitSvc.delete).not.toHaveBeenCalled();
    expect(component.error()).toBeTruthy();
  });

  it('should handle service.delete error', () => {
    spyOn(window, 'confirm').and.returnValue(true);
    visitSvc.delete.and.returnValue(
      throwError(() => ({ error: { message: 'Backend error' } }))
    );

    component.onSelectVisit('Visit-INPROG');
    component.deleteVisit();

    expect(component.error()).toBe('Backend error');
  });
});
