// incidents-search.component.spec.ts
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import Swal from 'sweetalert2';

import { IncidentsSearchComponent } from './incidents-search.component';
import { IncidentsService } from '../services/incidents.service';
import { IncidentTypesService } from '../../incident-types/services/incident-types.service';

describe('IncidentsSearchComponent', () => {
  let fixture: ComponentFixture<IncidentsSearchComponent>;
  let component: IncidentsSearchComponent;

  const incidentsSvc = jasmine.createSpyObj('IncidentsService', ['list']);
  const typesSvc = jasmine.createSpyObj('IncidentTypesService', ['list']);

  beforeEach(async () => {
    spyOn(Swal, 'fire').and.returnValue(Promise.resolve({} as any));

    await TestBed.configureTestingModule({
      imports: [IncidentsSearchComponent],
      providers: [
        { provide: IncidentsService, useValue: incidentsSvc },
        { provide: IncidentTypesService, useValue: typesSvc }
      ]
    })
      .overrideComponent(IncidentsSearchComponent, { set: { template: '' } })
      .compileComponents();

    fixture = TestBed.createComponent(IncidentsSearchComponent);
    component = fixture.componentInstance;
  });

  beforeEach(() => {
    incidentsSvc.list.calls.reset();
    typesSvc.list.calls.reset();
    (Swal.fire as any).calls.reset();
  });

  it('should create', () => {
    typesSvc.list.and.returnValue(of([] as any));
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  it('ngOnInit should load incident types when list returns array', () => {
    typesSvc.list.and.returnValue(of([{ id: 'T-INC0001', name: 'Slip' }] as any));

    fixture.detectChanges();

    expect(typesSvc.list).toHaveBeenCalled();
    expect(component.types.length).toBe(1);
  });

  it('onSearch should set results when API returns array', () => {
    typesSvc.list.and.returnValue(of([] as any));
    fixture.detectChanges();

    incidentsSvc.list.and.returnValue(
      of([{ id: 'INC-1', incidentTypeId: 'T-INC0001', status: 'ACTIVE', scope: 'ALL_ONGOING', startTime: 'x' }] as any)
    );

    component.vesselName = 'Ever';
    component.onSearch();

    expect(incidentsSvc.list).toHaveBeenCalled();
    expect(component.results.length).toBe(1);
    expect(component.emptyMessage).toBe('');
  });

  it('onSearch should set emptyMessage when API returns message object', () => {
    typesSvc.list.and.returnValue(of([] as any));
    fixture.detectChanges();

    incidentsSvc.list.and.returnValue(of({ message: 'No incidents have been found.' } as any));

    component.onSearch();

    expect(component.results.length).toBe(0);
    expect(component.emptyMessage).toContain('No incidents');
  });

  it('onSearch should show error alert on failure', () => {
    typesSvc.list.and.returnValue(of([] as any));
    fixture.detectChanges();

    incidentsSvc.list.and.returnValue(throwError(() => ({ error: { error: 'Fail' } })));

    component.onSearch();

    expect(Swal.fire).toHaveBeenCalled();
    expect(component.loading).toBeFalse();
  });

  it('reset should clear filters and results', () => {
    component.vesselName = 'x';
    component.results = [{ id: 'INC-1' } as any];
    component.emptyMessage = 'msg';

    component.reset();

    expect(component.vesselName).toBe('');
    expect(component.results.length).toBe(0);
    expect(component.emptyMessage).toBe('');
  });
});
