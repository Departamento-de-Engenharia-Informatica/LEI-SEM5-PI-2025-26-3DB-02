import { TestBed } from '@angular/core/testing';
import {delay, of, throwError} from 'rxjs';
import { NO_ERRORS_SCHEMA } from '@angular/core';

import { VesselVisitListComponent } from './list.component';
import { VesselVisitService } from '../services/vessel-visit.service';
import { VesselVisitDto } from '../models/vessel-visit.dto';

describe('VesselVisitListComponent', () => {
  let component: VesselVisitListComponent;
  let fixture: any;
  let service: jasmine.SpyObj<VesselVisitService>;

  const mockVisits: VesselVisitDto[] = [
    {
      id: 'Visit-001',
      eta: '2025-01-01T10:00:00Z',
      etd: '2025-01-01T18:00:00Z',
      status: 'InProgress',
      dockId: { entityID: 'Dock-FDR-1' },
      representativeId: '900000001',
      vesselId: 9988776,
      justification: null,
      crewInfo: null,
      manifests: null
    }
  ];

  beforeEach(async () => {
    const svc = jasmine.createSpyObj('VesselVisitService', ['getAll']);

    await TestBed.configureTestingModule({
      imports: [VesselVisitListComponent],
      providers: [
        { provide: VesselVisitService, useValue: svc }
      ],
      schemas: [NO_ERRORS_SCHEMA] // ignora subcomponentes/estruturas HTML
    }).compileComponents();

    service = TestBed.inject(VesselVisitService) as jasmine.SpyObj<VesselVisitService>;

    fixture = TestBed.createComponent(VesselVisitListComponent);
    component = fixture.componentInstance;
  });

  // ------------------------------------------------------
  // BASICS
  // ------------------------------------------------------

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // ------------------------------------------------------
  // LOAD SUCCESS
  // ------------------------------------------------------

  it('should load all visits when loadAllVisits is called', () => {
    service.getAll.and.returnValue(of(mockVisits));

    component.loadAllVisits();
    fixture.detectChanges();

    expect(service.getAll).toHaveBeenCalled();
    expect(component.visits().length).toBe(1);

    const visit = component.visits()[0];
    expect(visit.id).toBe('Visit-001');
    expect(visit.dockId.entityID).toBe('Dock-FDR-1');
  });

  // ------------------------------------------------------
  // EMPTY RESULT
  // ------------------------------------------------------

  it('should handle empty visit list', () => {
    service.getAll.and.returnValue(of([]));

    component.loadAllVisits();
    fixture.detectChanges();

    expect(component.visits().length).toBe(0);
  });

  // ------------------------------------------------------
  // ERROR CASE
  // ------------------------------------------------------

  it('should set error() state when service returns an error', () => {
    service.getAll.and.returnValue(throwError(() => new Error('Server error')));

    component.loadAllVisits();
    fixture.detectChanges();

    expect(component.error()).toBeTruthy();
    expect(component.visits().length).toBe(0);
  });

  // ------------------------------------------------------
  // LOADING FLAG
  // ------------------------------------------------------

  it('should toggle loading() during request', (done) => { // Adicionar 'done' para assincronia
    // Simula um atraso para que o loading: true possa ser verificado
    service.getAll.and.returnValue(of(mockVisits).pipe(delay(10)));

    expect(component.loading()).toBeFalse();

    component.loadAllVisits();
    expect(component.loading()).toBeTrue();

    // espera pelo delay
    setTimeout(() => {
      fixture.detectChanges();
      expect(component.loading()).toBeFalse();
      done();
    }, 20);
  });
});
