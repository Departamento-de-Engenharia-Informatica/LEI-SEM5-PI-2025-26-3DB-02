import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import Swal from 'sweetalert2';

import { VveSearchComponent } from './vve-search.component';
import { VesselVisitExecutionService } from '../services/vessel-visit-execution.service';

describe('VveSearchComponent', () => {
  let fixture: ComponentFixture<VveSearchComponent>;
  let component: VveSearchComponent;

  const svc = jasmine.createSpyObj('VesselVisitExecutionService', ['search', 'listAll']);

  beforeEach(async () => {
    spyOn(Swal, 'fire').and.returnValue(Promise.resolve({} as any));

    await TestBed.configureTestingModule({
      imports: [VveSearchComponent],
      providers: [{ provide: VesselVisitExecutionService, useValue: svc }]
    })
      .overrideComponent(VveSearchComponent, { set: { template: '' } })
      .compileComponents();

    fixture = TestBed.createComponent(VveSearchComponent);
    component = fixture.componentInstance;
  });

  beforeEach(() => {
    svc.search.calls.reset();
    svc.listAll.calls.reset();
    (Swal.fire as any).calls.reset();
  });

  it('should create and load filter options on init', () => {
    svc.listAll.and.returnValue(of([
      { vesselId: 'VES-2' },
      { vesselId: 'VES-1' },
      { vesselId: 'VES-1' },
      { vesselId: '' },
      { vesselId: null }
    ] as any));

    fixture.detectChanges();

    expect(component).toBeTruthy();
    expect(svc.listAll).toHaveBeenCalled();
    expect(component.vesselOptions).toEqual(['VES-1', 'VES-2']);
  });

  it('should keep vesselOptions empty if listAll fails', () => {
    svc.listAll.and.returnValue(throwError(() => new Error('fail')));

    fixture.detectChanges();

    expect(svc.listAll).toHaveBeenCalled();
    expect(component.vesselOptions).toEqual([]);
  });

  it('should call search with converted ISO dates and trimmed filters, then set results', () => {
    svc.listAll.and.returnValue(of([] as any));
    fixture.detectChanges();

    const mock = [
      { id: 'VVE-1', vesselId: 'VES-1', status: 'IN_PROGRESS' }
    ] as any;

    svc.search.and.returnValue(of(mock));

    component.from = '2025-12-25T00:00';
    component.to = '2025-12-26T00:00';
    component.vesselId = '  VES-1 ';
    component.status = ' IN_PROGRESS ';

    component.onSearch();

    expect(svc.search).toHaveBeenCalled();

    const query = svc.search.calls.mostRecent().args[0];
    expect(typeof query.from).toBe('string');
    expect(typeof query.to).toBe('string');
    expect(query.vesselId).toBe('VES-1');
    expect(query.status).toBe('IN_PROGRESS');

    expect(component.hasSearched).toBeTrue();
    expect(component.loading).toBeFalse();
    expect(component.results).toEqual(mock);
  });

  it('should handle search returning empty results', () => {
    svc.listAll.and.returnValue(of([] as any));
    fixture.detectChanges();

    svc.search.and.returnValue(of([] as any));

    component.onSearch();

    expect(component.hasSearched).toBeTrue();
    expect(component.results).toEqual([]);
    expect(component.loading).toBeFalse();
  });

  it('should show error alert on search failure', () => {
    svc.listAll.and.returnValue(of([] as any));
    fixture.detectChanges();

    svc.search.and.returnValue(throwError(() => ({ error: { message: 'Boom' } })));

    component.onSearch();

    expect(Swal.fire).toHaveBeenCalled();
    expect(component.loading).toBeFalse();
    expect(component.hasSearched).toBeTrue();
  });

  it('reset should clear filters and results and hasSearched', () => {
    svc.listAll.and.returnValue(of([] as any));
    fixture.detectChanges();

    component.from = 'x';
    component.to = 'y';
    component.vesselId = 'z';
    component.status = 'IN_PROGRESS';
    component.results = [{ id: 'VVE-1' } as any];
    component.hasSearched = true;

    component.reset();

    expect(component.from).toBe('');
    expect(component.to).toBe('');
    expect(component.vesselId).toBe('');
    expect(component.status).toBe('');
    expect(component.results.length).toBe(0);
    expect(component.hasSearched).toBeFalse();
  });
});
