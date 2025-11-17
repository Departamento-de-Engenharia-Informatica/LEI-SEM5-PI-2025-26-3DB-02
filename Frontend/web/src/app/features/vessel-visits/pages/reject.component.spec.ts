import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { VesselVisitRejectComponent } from './reject.component';
import { VesselVisitService } from '../services/vessel-visit.service';
import { AuthService } from '@auth0/auth0-angular';
import { CommonModule } from '@angular/common';
import { Status, VesselVisitDto } from '../models/vessel-visit.dto';

describe('VesselVisitRejectComponent', () => {
  let component: VesselVisitRejectComponent;
  let fixture: any;
  let visitSvc: jasmine.SpyObj<VesselVisitService>;
  let authSvc: Partial<AuthService>;

  const mockVisits: VesselVisitDto[] = [
    {
      id: 'Visit-1',
      eta: '2026-01-31T18:54:00Z',
      etd: '2026-02-03T18:55:00Z',
      status: 'Submitted' as Status,
      dockId: { entityID: 'Dock-1' },
      representativeId: '900000001',
      vesselId: 1122336,
      justification: null,
      crewInfo: null,
      manifests: null
    }
  ];

  beforeEach(async () => {
    visitSvc = jasmine.createSpyObj('VesselVisitService', [
      'getAll',
      'getById',
      'reject'
    ]);

    visitSvc.getAll.and.returnValue(of(mockVisits));
    visitSvc.getById.and.returnValue(of(mockVisits[0]));
    visitSvc.reject.and.returnValue(of(mockVisits[0]));

    authSvc = {
      user$: of({ email: 'officer@test.com' } as any)
    };

    await TestBed.configureTestingModule({
      imports: [CommonModule, VesselVisitRejectComponent],
      providers: [
        { provide: VesselVisitService, useValue: visitSvc },
        { provide: AuthService, useValue: authSvc }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(VesselVisitRejectComponent);
    component = fixture.componentInstance;
    fixture.detectChanges(); // ngOnInit -> loadVisits + loadOfficerId
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load submitted visits on init', () => {
    expect(visitSvc.getAll).toHaveBeenCalled();
    expect(component.visitsSubmitted().length).toBe(1);
    expect(component.visitsSubmitted()[0].status).toBe('Submitted');
  });

  it('should load officerId from auth service', () => {
    expect(component.officerId()).toBe('officer@test.com');
  });

  it('should select a visit and load its details', () => {
    component.onSelectVisit('Visit-1');
    expect(component.selectedVisitId()).toBe('Visit-1');
    expect(visitSvc.getById).toHaveBeenCalledWith('Visit-1');
    expect(component.visit()).not.toBeNull();
    expect(component.visit()!.id).toBe('Visit-1');
  });

  it('should call service.reject with id, justification and officerId', () => {
    component.onSelectVisit('Visit-1');
    component.justification.set('Invalid cargo documentation');

    component.reject();

    expect(visitSvc.reject).toHaveBeenCalledTimes(1);
    const [idArg, justArg, officerArg] =
      visitSvc.reject.calls.mostRecent().args;

    expect(idArg).toBe('Visit-1');
    expect(justArg).toBe('Invalid cargo documentation');
    expect(officerArg).toBe('officer@test.com');

    // lista deve ficar vazia (visit removida)
    expect(component.visitsSubmitted().length).toBe(0);
  });

  it('should not call reject if no visit selected', () => {
    component.selectedVisitId.set('');
    component.justification.set('Some reason');

    component.reject();

    expect(visitSvc.reject).not.toHaveBeenCalled();
    expect(component.error()).toBeTruthy();
  });

  it('should not call reject if justification is empty', () => {
    component.onSelectVisit('Visit-1');
    component.justification.set('   ');

    component.reject();

    expect(visitSvc.reject).not.toHaveBeenCalled();
    expect(component.error()).toBe('Justification is required.');
  });

  it('should handle service.reject error', () => {
    visitSvc.reject.and.returnValue(
      throwError(() => ({ error: { message: 'Backend error' } }))
    );

    component.onSelectVisit('Visit-1');
    component.justification.set('Some reason');
    component.reject();

    expect(component.error()).toBe('Backend error');
  });
});

