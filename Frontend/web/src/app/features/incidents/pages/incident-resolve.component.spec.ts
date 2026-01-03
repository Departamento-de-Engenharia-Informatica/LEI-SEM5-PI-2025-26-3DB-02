import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import Swal from 'sweetalert2';

import { IncidentResolveComponent } from './incident-resolve.component';
import { IncidentsService } from '../services/incidents.service';

describe('IncidentResolveComponent', () => {
  let fixture: ComponentFixture<IncidentResolveComponent>;
  let component: IncidentResolveComponent;

  const svc = jasmine.createSpyObj('IncidentsService', ['resolve']);

  beforeEach(async () => {
    spyOn(Swal, 'fire').and.returnValue(Promise.resolve({} as any));

    await TestBed.configureTestingModule({
      imports: [IncidentResolveComponent],
      providers: [{ provide: IncidentsService, useValue: svc }]
    })
      .overrideComponent(IncidentResolveComponent, { set: { template: '' } })
      .compileComponents();

    fixture = TestBed.createComponent(IncidentResolveComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  beforeEach(() => {
    svc.resolve.calls.reset();
    (Swal.fire as any).calls.reset();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should call resolve and reset on success', () => {
    svc.resolve.and.returnValue(of({ id: 'INC-001', status: 'RESOLVED' } as any));

    component.id = '  INC-001 ';
    component.endTime = '2025-12-26T15:30';
    component.onResolve();

    expect(svc.resolve).toHaveBeenCalled();
    const [id, dto] = svc.resolve.calls.mostRecent().args;
    expect(id).toBe('INC-001');
    expect(dto.endTime).toBeTruthy();
    expect(component.id).toBe('');
  });

  it('should show error alert on resolve failure', () => {
    svc.resolve.and.returnValue(throwError(() => ({ error: { error: 'Fail' } })));

    component.id = 'INC-002';
    component.endTime = '2025-12-26T15:30';
    component.onResolve();

    expect(Swal.fire).toHaveBeenCalled();
    expect(component.loading).toBeFalse();
  });
});
