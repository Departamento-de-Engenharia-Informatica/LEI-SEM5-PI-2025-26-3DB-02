import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { CommonModule } from '@angular/common';
import { VesselVisitCancelComponent } from './cancel.component';
import { VesselVisitService } from '../services/vessel-visit.service';
import { Status, VesselVisitDto } from '../models/vessel-visit.dto';

describe('VesselVisitCancelComponent', () => {
  let component: VesselVisitCancelComponent;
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
    }
  ];

  beforeEach(async () => {
    visitSvc = jasmine.createSpyObj('VesselVisitService', [
      'getAll',
      'getById',
      'cancel'
    ]);

    visitSvc.getAll.and.returnValue(of(mockVisits));
    visitSvc.getById.and.returnValue(of(mockVisits[0]));
    visitSvc.cancel.and.returnValue(
      of({ ...mockVisits[0], status: 'Cancelled' as Status })
    );

    await TestBed.configureTestingModule({
      imports: [CommonModule, VesselVisitCancelComponent],
      providers: [{ provide: VesselVisitService, useValue: visitSvc }]
    }).compileComponents();

    fixture = TestBed.createComponent(VesselVisitCancelComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load cancelable visits (InProgress & Submitted) on init', () => {
    expect(visitSvc.getAll).toHaveBeenCalled();
    expect(component.visitsCancelable().length).toBe(2);
    expect(component.visitsCancelable().map(v => v.status as Status))
      .toEqual(['InProgress', 'Submitted']);
  });

  it('should select a visit and load its details', () => {
    component.onSelectVisit('Visit-INPROG');
    expect(component.selectedVisitId()).toBe('Visit-INPROG');
    expect(visitSvc.getById).toHaveBeenCalledWith('Visit-INPROG');
    expect(component.visit()).not.toBeNull();
    expect(component.visit()!.id).toBe('Visit-INPROG');
  });

  it('should call service.cancel with id and reason', () => {
    component.onSelectVisit('Visit-INPROG');
    component.reason.set('Bad weather conditions');

    component.cancelVisit();

    expect(visitSvc.cancel).toHaveBeenCalledTimes(1);
    const [idArg, reasonArg] = visitSvc.cancel.calls.mostRecent().args;

    expect(idArg).toBe('Visit-INPROG');
    expect(reasonArg).toBe('Bad weather conditions');

    expect(
      component.visitsCancelable().find(v => v.id === 'Visit-INPROG')
    ).toBeUndefined();
  });

  it('should allow cancel without reason (null reason)', () => {
    visitSvc.cancel.calls.reset();

    component.onSelectVisit('Visit-SUBMITTED');
    component.reason.set('   ');

    component.cancelVisit();

    const [, reasonArg] = visitSvc.cancel.calls.mostRecent().args;
    expect(reasonArg).toBeNull();
  });

  it('should not call cancel if no visit selected', () => {
    component.selectedVisitId.set('');
    component.reason.set('Some reason');

    component.cancelVisit();

    expect(visitSvc.cancel).not.toHaveBeenCalled();
    expect(component.error()).toBeTruthy();
  });

  it('should handle service.cancel error', () => {
    visitSvc.cancel.and.returnValue(
      throwError(() => ({ error: { message: 'Backend error' } }))
    );

    component.onSelectVisit('Visit-INPROG');
    component.reason.set('Some reason');
    component.cancelVisit();

    expect(component.error()).toBe('Backend error');
  });
});
