import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { CommonModule } from '@angular/common';

import { VesselVisitSearchComponent } from './search.component';
import { VesselVisitService } from '../services/vessel-visit.service';
import { Status, VesselVisitDto } from '../models/vessel-visit.dto';

describe('VesselVisitSearchComponent', () => {
  let component: VesselVisitSearchComponent;
  let fixture: any;
  let visitSvc: jasmine.SpyObj<VesselVisitService>;

  const mockVisits: VesselVisitDto[] = [
    {
      id: 'Visit-1',
      eta: '2025-01-01T10:00:00Z',
      etd: '2025-01-02T12:00:00Z',
      status: 'InProgress' as Status,
      dockId: { entityID: 'Dock-1' },
      representativeId: '900000001',
      vesselId: 1234567,
      justification: null,
      crewInfo: null,
      manifests: []
    }
  ];

  beforeEach(async () => {
    const svcSpy = jasmine.createSpyObj<VesselVisitService>('VesselVisitService', ['search']);

    await TestBed.configureTestingModule({
      imports: [CommonModule, VesselVisitSearchComponent],
      providers: [{ provide: VesselVisitService, useValue: svcSpy }]
    }).compileComponents();

    visitSvc = TestBed.inject(VesselVisitService) as jasmine.SpyObj<VesselVisitService>;
    // ✔ devolve Observable<VesselVisitDto[]>
    visitSvc.search.and.returnValue(of(mockVisits));

    fixture = TestBed.createComponent(VesselVisitSearchComponent);
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // --- INPUT HANDLERS -------------------------------------------------------

  it('should update callerRepId filter when typing', () => {
    component.onCallerRepIdInput('900000003');
    expect(component.callerRepId()).toBe('900000003');
  });

  it('should update vesselImo filter when typing', () => {
    component.onVesselImoInput('2233444');
    expect(component.vesselImo()).toBe('2233444');
  });

  it('should update status on change', () => {
    component.onStatusChange('Approved');
    expect(component.status()).toBe('Approved');
  });

  it('should update representativeId filter', () => {
    component.onRepresentativeIdInput('900000010');
    expect(component.representativeId()).toBe('900000010');
  });

  it('should update ETA range', () => {
    component.onFromEtaInput('2025-02-01T10:00');
    component.onToEtaInput('2025-02-02T10:00');
    expect(component.fromEtaLocal()).toBe('2025-02-01T10:00');
    expect(component.toEtaLocal()).toBe('2025-02-02T10:00');
  });

  it('should update ETD range', () => {
    component.onFromEtdInput('2025-03-01T10:00');
    component.onToEtdInput('2025-03-02T10:00');
    expect(component.fromEtdLocal()).toBe('2025-03-01T10:00');
    expect(component.toEtdLocal()).toBe('2025-03-02T10:00');
  });

  // --- SEARCH ---------------------------------------------------------------

  it('should call service.search() with the current filters', () => {
    // definir alguns filtros
    component.onCallerRepIdInput('900000003');
    component.onVesselImoInput('5566778');
    component.onStatusChange('InProgress');

    component.search();

    expect(visitSvc.search).toHaveBeenCalledTimes(1);

    const args = visitSvc.search.calls.mostRecent().args[0];

    expect(args.callerRepId).toBe('900000003');
    expect(args.vesselImo).toBe('5566778');
    expect(args.status).toBe('InProgress');

    // mock devolve mockVisits
    expect(component.results().length).toBe(1);
    expect(component.error()).toBeNull();
    expect(component.loading()).toBeFalse();
  });

  it('should show error if service fails', () => {
    // força um cenário "erro" devolvendo algo inesperado
    visitSvc.search.and.returnValue(of(null as unknown as VesselVisitDto[]));

    component.search();

    // o componente trata null como erro (conforme combinámos)
    expect(component.error()).toBeTruthy();
    expect(component.results().length).toBe(0);
  });

  // --- CLEAR ----------------------------------------------------------------

  it('should clear filters and results when clear() is called', () => {
    component.onCallerRepIdInput('900000003');
    component.onVesselImoInput('1234556');
    // ✔ set com tipo correto
    component.results.set(mockVisits);

    component.clear();

    expect(component.callerRepId()).toBe('');
    expect(component.vesselImo()).toBe('');
    expect(component.status()).toBe('');
    expect(component.representativeId()).toBe('');
    expect(component.results().length).toBe(0);
  });

  // --- RESULTS RENDERING ----------------------------------------------------

  it('should handle empty results', () => {
    visitSvc.search.and.returnValue(of([] as VesselVisitDto[]));

    component.onCallerRepIdInput('900000001');
    component.search();

    expect(component.results().length).toBe(0);
    expect(component.error()).toBeNull();
  });
});

