import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import Swal from 'sweetalert2';

import { IncidentUpdateComponent } from './incident-update.component';
import { IncidentsService } from '../services/incidents.service';
import { IncidentTypesService } from '../../incident-types/services/incident-types.service';

describe('IncidentUpdateComponent', () => {
  let fixture: ComponentFixture<IncidentUpdateComponent>;
  let component: IncidentUpdateComponent;

  const incidentsSvc = jasmine.createSpyObj('IncidentsService', ['update']);
  const typesSvc = jasmine.createSpyObj('IncidentTypesService', ['list']);

  beforeEach(async () => {
    spyOn(Swal, 'fire').and.returnValue(Promise.resolve({} as any));

    typesSvc.list.and.returnValue(of([
      { id: 'T-INC0001', name: 'Safety', description: 'Safety incidents', severity: 'MAJOR' } as any
    ]));

    incidentsSvc.update.and.returnValue(of({ id: 'INC-001' } as any));

    await TestBed.configureTestingModule({
      imports: [IncidentUpdateComponent],
      providers: [
        { provide: IncidentsService, useValue: incidentsSvc },
        { provide: IncidentTypesService, useValue: typesSvc },
      ]
    })
      .overrideComponent(IncidentUpdateComponent, { set: { template: '' } })
      .compileComponents();

    fixture = TestBed.createComponent(IncidentUpdateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  beforeEach(() => {
    incidentsSvc.update.calls.reset();
    typesSvc.list.calls.reset();
    (Swal.fire as any).calls.reset();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should call update with trimmed id and payload, then reset on success', () => {
    incidentsSvc.update.and.returnValue(of({ id: 'INC-001' } as any));

    component.id = '  INC-001  ';
    component.description = '  Updated desc  ';
    component.incidentTypeId = 'T-INC0003';
    component.scope = 'SPECIFIC';
    component.status = 'ACTIVE';
    component.affectedVveIdsText = ' A, B , ,C ';
    component.upcomingFrom = '2025-12-25T10:00';
    component.upcomingTo = '2025-12-26T11:00';
    component.endTime = '';

    component.onUpdate();

    expect(incidentsSvc.update).toHaveBeenCalled();

    const [id, payload] = incidentsSvc.update.calls.mostRecent().args as any[];
    expect(id).toBe('INC-001');
    expect(payload.description).toBe('Updated desc');
    expect(payload.incidentTypeId).toBe('T-INC0003');
    expect(payload.scope).toBe('SPECIFIC');
    expect(payload.status).toBe('ACTIVE');
    expect(payload.affectedVveIds).toEqual(['A', 'B', 'C']);
    expect(payload.upcomingFrom.endsWith('Z')).toBeTrue();
    expect(payload.upcomingTo.endsWith('Z')).toBeTrue();

    expect(component.loading).toBeFalse();
    expect(component.id).toBe('');
    expect(component.description).toBe('');
  });

  it('should show error alert on update failure', () => {
    incidentsSvc.update.and.returnValue(throwError(() => ({ error: { message: 'Nope' } })));

    component.id = 'INC-FAIL';
    component.description = 'x';

    component.onUpdate();

    expect(Swal.fire).toHaveBeenCalled();
    expect(component.loading).toBeFalse();
  });
});
