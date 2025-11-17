import { TestBed } from '@angular/core/testing';
import { CommonModule } from '@angular/common';
import { of, throwError } from 'rxjs';

import { VesselVisitSubmitComponent } from './submit.component';
import { VesselVisitService } from '../services/vessel-visit.service';
import { Router } from '@angular/router';
import { Status, VesselVisitDto } from '../models/vessel-visit.dto';

describe('VesselVisitSubmitComponent', () => {
  let component: VesselVisitSubmitComponent;
  let fixture: any;
  let svc: jasmine.SpyObj<VesselVisitService>;
  let router: jasmine.SpyObj<Router>;

  const mockVisitInProgress: VesselVisitDto = {
    id: 'Visit-1',
    eta: '2025-01-01T10:00:00Z',
    etd: '2025-01-02T12:00:00Z',
    status: 'InProgress',
    dockId: { entityID: 'Dock-FDR-1' },
    representativeId: '900000001',
    vesselId: 1234567,
    justification: null,
    crewInfo: null,
    manifests: null
  };

  const mockVisitSubmitted: VesselVisitDto = {
    ...mockVisitInProgress,
    status: 'Submitted' as Status
  };

  beforeEach(async () => {
    const svcSpy = jasmine.createSpyObj<VesselVisitService>('VesselVisitService', [
      'getAll',
      'getById',
      'submit'
    ]);

    const routerSpy = jasmine.createSpyObj<Router>('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [CommonModule, VesselVisitSubmitComponent],
      providers: [
        { provide: VesselVisitService, useValue: svcSpy },
        { provide: Router, useValue: routerSpy }
      ]
    }).compileComponents();

    svc = TestBed.inject(VesselVisitService) as jasmine.SpyObj<VesselVisitService>;
    router = TestBed.inject(Router) as jasmine.SpyObj<Router>;

    svc.getAll.and.returnValue(of([mockVisitInProgress]));
    svc.getById.and.returnValue(of(mockVisitInProgress));
    svc.submit.and.returnValue(of(mockVisitSubmitted));

    fixture = TestBed.createComponent(VesselVisitSubmitComponent);
    component = fixture.componentInstance;

    fixture.detectChanges(); // dispara ngOnInit -> loadInProgressVisits
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load only InProgress visits on init', () => {
    expect(svc.getAll).toHaveBeenCalled();
    expect(component.visitsInProgress().length).toBe(1);
    expect(component.visitsInProgress()[0].status).toBe('InProgress');
    expect(component.loadingList()).toBeFalse();
  });

  it('should select visit and load details on onSelectVisit', () => {
    component.onSelectVisit('Visit-1');

    expect(component.selectedVisitId()).toBe('Visit-1');
    expect(svc.getById).toHaveBeenCalledWith('Visit-1');

    const v = component.visit();
    expect(v).toBeTruthy();
    expect(v?.id).toBe('Visit-1');
  });

  it('should clear visit when empty id selected', () => {
    component.onSelectVisit('Visit-1');
    expect(component.visit()).toBeTruthy();

    component.onSelectVisit('');
    expect(component.selectedVisitId()).toBe('');
    expect(component.visit()).toBeNull();
  });

  it('should submit selected InProgress visit', () => {
    // simular seleção
    component.onSelectVisit('Visit-1');
    svc.submit.calls.reset(); // limpar contagem anterior, se houver

    component.submit();

    expect(svc.submit).toHaveBeenCalledTimes(1);
    expect(svc.submit).toHaveBeenCalledWith('Visit-1');

    // depois do submit, a visita fica Submitted e sai da lista de InProgress
    const v = component.visit();
    expect(v?.status).toBe('Submitted');
    expect(component.visitsInProgress().length).toBe(0);
    expect(component.selectedVisitId()).toBe('');
    expect(component.success()).toBeTruthy();
    expect(component.loadingSubmit()).toBeFalse();
  });

  it('should not submit if no visit selected', () => {
    component.selectedVisitId.set('');
    component.visit.set(null);

    component.submit();

    expect(svc.submit).not.toHaveBeenCalled();
    expect(component.error()).toBeTruthy();
  });

  it('should not submit if visit is not InProgress', () => {
    component.selectedVisitId.set('Visit-1');
    component.visit.set({ ...mockVisitInProgress, status: 'Approved' });

    component.submit();

    expect(svc.submit).not.toHaveBeenCalled();
    expect(component.error()).toBeTruthy();
  });

  it('should handle submit error from service', () => {
    component.onSelectVisit('Visit-1');

    svc.submit.and.returnValue(
      throwError(() => ({ error: { message: 'Boom' } }))
    );

    component.submit();

    expect(component.error()).toBe('Boom');
    expect(component.loadingSubmit()).toBeFalse();
  });

  it('should navigate back on back()', () => {
    component.back();
    expect(router.navigate).toHaveBeenCalledWith(['/app/vessel-visits']);
  });
});

