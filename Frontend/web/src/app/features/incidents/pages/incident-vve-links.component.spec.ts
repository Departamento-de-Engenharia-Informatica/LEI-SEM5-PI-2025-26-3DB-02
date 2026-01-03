// incident-vve-links.component.spec.ts
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import Swal from 'sweetalert2';

import { IncidentVveLinksComponent } from './incident-vve-links.component';
import { IncidentsService } from '../services/incidents.service';

describe('IncidentVveLinksComponent', () => {
  let fixture: ComponentFixture<IncidentVveLinksComponent>;
  let component: IncidentVveLinksComponent;

  const svc = jasmine.createSpyObj('IncidentsService', ['attachVve', 'detachVve']);

  beforeEach(async () => {
    spyOn(Swal, 'fire').and.returnValue(Promise.resolve({} as any));

    await TestBed.configureTestingModule({
      imports: [IncidentVveLinksComponent],
      providers: [{ provide: IncidentsService, useValue: svc }]
    })
      .overrideComponent(IncidentVveLinksComponent, { set: { template: '' } })
      .compileComponents();

    fixture = TestBed.createComponent(IncidentVveLinksComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  beforeEach(() => {
    svc.attachVve.calls.reset();
    svc.detachVve.calls.reset();
    (Swal.fire as any).calls.reset();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('onAttach should call attachVve with trimmed ids, then reset on success', () => {
    svc.attachVve.and.returnValue(of({ attached: true } as any));

    component.incidentId = '  INC-001 ';
    component.vveId = '  Visit-1 ';
    component.onAttach();

    expect(svc.attachVve).toHaveBeenCalledWith('INC-001', { vveId: 'Visit-1' });
    expect(component.incidentId).toBe('');
    expect(component.vveId).toBe('');
  });

  it('onAttach should show error alert on failure', () => {
    svc.attachVve.and.returnValue(throwError(() => ({ error: { message: 'Nope' } })));

    component.incidentId = 'INC-001';
    component.vveId = 'Visit-1';
    component.onAttach();

    expect(Swal.fire).toHaveBeenCalled();
    expect(component.loading).toBeFalse();
  });

  it('onDetach should call detachVve with trimmed ids, then reset on success', () => {
    svc.detachVve.and.returnValue(of({ detached: true } as any));

    component.incidentId = '  INC-001 ';
    component.vveId = '  Visit-1 ';
    component.onDetach();

    expect(svc.detachVve).toHaveBeenCalledWith('INC-001', { vveId: 'Visit-1' });
    expect(component.incidentId).toBe('');
    expect(component.vveId).toBe('');
  });

  it('onDetach should show error alert on failure', () => {
    svc.detachVve.and.returnValue(throwError(() => ({ error: { error: 'Fail' } })));

    component.incidentId = 'INC-001';
    component.vveId = 'Visit-1';
    component.onDetach();

    expect(Swal.fire).toHaveBeenCalled();
    expect(component.loading).toBeFalse();
  });
});
