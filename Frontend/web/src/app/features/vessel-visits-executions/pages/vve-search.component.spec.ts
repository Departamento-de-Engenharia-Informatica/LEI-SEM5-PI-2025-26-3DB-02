// src/app/features/vessel-visits-executions/pages/vve-search.component.spec.ts

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { of, Subject, throwError } from 'rxjs';
import Swal from 'sweetalert2';

import { VveSearchComponent } from './vve-search.component';
import { VesselVisitExecutionService } from '../services/vessel-visit-execution.service';

describe('VveSearchComponent', () => {
  let component: VveSearchComponent;
  let fixture: ComponentFixture<VveSearchComponent>;
  let serviceSpy: jasmine.SpyObj<VesselVisitExecutionService>;

  beforeEach(async () => {
    const spy = jasmine.createSpyObj('VesselVisitExecutionService', ['listAll', 'search']);

    await TestBed.configureTestingModule({
      imports: [VveSearchComponent, FormsModule],
      providers: [{ provide: VesselVisitExecutionService, useValue: spy }]
    }).compileComponents();

    serviceSpy = TestBed.inject(VesselVisitExecutionService) as jasmine.SpyObj<VesselVisitExecutionService>;
    fixture = TestBed.createComponent(VveSearchComponent);
    component = fixture.componentInstance;
  });

  it('should load vessel options on init', () => {
    const mockList = [
      { vesselId: 'Ever Summit' } as any,
      { vesselId: 'MSC Aurora' } as any,
      { vesselId: 'Ever Summit' } as any,
      { vesselId: '' } as any,
      { vesselId: null } as any
    ];

    serviceSpy.listAll.and.returnValue(of(mockList));

    fixture.detectChanges();

    expect(serviceSpy.listAll).toHaveBeenCalled();
    expect(component.vesselOptions).toEqual(['Ever Summit', 'MSC Aurora']);
  });

  it('should keep vessel options empty if listAll fails', () => {
    serviceSpy.listAll.and.returnValue(throwError(() => new Error('fail')));

    fixture.detectChanges();

    expect(component.vesselOptions).toEqual([]);
  });

  it('should call search and set results on success', () => {
    const mockResults = [
      {
        id: 'Visit-1',
        vvnId: 'VVN-1',
        vesselId: 'Ever Summit',
        status: 'in_progress',
        actualDockId: 'Dock-1',
        actualArrivalTime: '2025-12-25T08:30:00Z',
        actualDepartureTime: null,
        waitingForBerthingMinutes: 10,
        berthOccupancyMinutes: null,
        turnaroundMinutes: null
      } as any
    ];

    serviceSpy.search.and.returnValue(of(mockResults));

    component.from = '2025-12-25T08:00';
    component.to = '2025-12-26T08:00';
    component.vesselId = ' Ever Summit ';
    component.status = ' IN_PROGRESS ';

    component.onSearch();

    expect(component.hasSearched).toBeTrue();
    expect(serviceSpy.search).toHaveBeenCalled();

    const calledQuery = serviceSpy.search.calls.mostRecent().args[0] as any;
    expect(calledQuery.from).toContain('2025-12-25');
    expect(calledQuery.to).toContain('2025-12-26');
    expect(calledQuery.vesselId).toBe('Ever Summit');
    expect(calledQuery.status).toBe('IN_PROGRESS');

    expect(component.results.length).toBe(1);
    expect(component.results[0].id).toBe('Visit-1');
    expect(component.loading).toBeFalse();
  });

  it('should handle null list by setting results to empty array', () => {
    serviceSpy.search.and.returnValue(of(null as any));

    component.onSearch();

    expect(component.results).toEqual([]);
    expect(component.loading).toBeFalse();
    expect(component.hasSearched).toBeTrue();
  });

  it('should show error alert when search fails', () => {
    const swalSpy = spyOn(Swal, 'fire').and.callThrough();
    const errorResponse = { error: { error: 'Server error.' } };
    serviceSpy.search.and.returnValue(throwError(() => errorResponse));

    component.onSearch();

    expect(swalSpy).toHaveBeenCalledWith(
      jasmine.objectContaining({
        title: 'Search failed',
        icon: 'error'
      })
    );
    expect(component.loading).toBeFalse();
    expect(component.hasSearched).toBeTrue();
  });

  it('should toggle loading during search request lifecycle', () => {
    const subject = new Subject<any[]>();
    serviceSpy.search.and.returnValue(subject.asObservable());

    component.onSearch();

    expect(component.loading).toBeTrue();

    subject.next([]);
    subject.complete();

    expect(component.loading).toBeFalse();
  });

  it('should reset all fields and results', () => {
    component.from = '2025-12-25T08:00';
    component.to = '2025-12-26T08:00';
    component.vesselId = 'Ever Summit';
    component.status = 'IN_PROGRESS';
    component.results = [{ id: 'x' } as any];
    component.hasSearched = true;

    component.reset();

    expect(component.from).toBe('');
    expect(component.to).toBe('');
    expect(component.vesselId).toBe('');
    expect(component.status).toBe('');
    expect(component.results).toEqual([]);
    expect(component.hasSearched).toBeFalse();
  });

  it('should not send vesselId/status when they are empty strings', () => {
    serviceSpy.search.and.returnValue(of([]));

    component.vesselId = '';
    component.status = '';

    component.onSearch();

    const calledQuery = serviceSpy.search.calls.mostRecent().args[0] as any;
    expect(calledQuery.vesselId).toBeUndefined();
    expect(calledQuery.status).toBeUndefined();
  });
});
