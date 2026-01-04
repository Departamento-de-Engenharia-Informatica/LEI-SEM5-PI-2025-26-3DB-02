import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { of, throwError, Subject } from 'rxjs';
import Swal from 'sweetalert2';

import { VveExecutedOperationsComponent } from './vve-executed-operations.component';
import { VesselVisitExecutionService } from '../services/vessel-visit-execution.service';

describe('VveExecutedOperationsComponent', () => {
  let component: VveExecutedOperationsComponent;
  let fixture: ComponentFixture<VveExecutedOperationsComponent>;
  let serviceSpy: jasmine.SpyObj<VesselVisitExecutionService>;

  beforeEach(async () => {
    const spy = jasmine.createSpyObj('VesselVisitExecutionService', ['listAll', 'addExecutedOperation']);

    await TestBed.configureTestingModule({
      imports: [VveExecutedOperationsComponent, FormsModule],
      providers: [{ provide: VesselVisitExecutionService, useValue: spy }]
    }).compileComponents();

    serviceSpy = TestBed.inject(VesselVisitExecutionService) as jasmine.SpyObj<VesselVisitExecutionService>;
    fixture = TestBed.createComponent(VveExecutedOperationsComponent);
    component = fixture.componentInstance;
  });

  it('should load active VVEs on init', () => {
    serviceSpy.listAll.and.returnValue(of([
      { id: '1', status: 'in_progress' } as any,
      { id: '2', status: 'completed' } as any
    ]));

    fixture.detectChanges();

    expect(component.availableVves.length).toBe(1);
    expect(component.availableVves[0].id).toBe('1');
  });

  it('should call addExecutedOperation in planned mode', () => {
    const swalSpy = spyOn(Swal, 'fire').and.callThrough();

    serviceSpy.listAll.and.returnValue(of([{ id: '1', status: 'in_progress' } as any]));
    serviceSpy.addExecutedOperation.and.returnValue(of({} as any));

    fixture.detectChanges();

    component.vveId = '1';
    component.mode = 'planned';
    component.operationPlanId = 'OPL-1';
    component.dockId = 'Dock-1';

    component.submit();

    expect(serviceSpy.addExecutedOperation).toHaveBeenCalled();
    expect(swalSpy).toHaveBeenCalledWith(jasmine.objectContaining({ icon: 'success' }));
  });

  it('should call addExecutedOperation in unplanned mode', () => {
    serviceSpy.listAll.and.returnValue(of([{ id: '1', status: 'in_progress' } as any]));
    serviceSpy.addExecutedOperation.and.returnValue(of({} as any));

    fixture.detectChanges();

    component.vveId = '1';
    component.mode = 'unplanned';
    component.dockId = 'Dock-1';
    component.craneId = 'Crane-1';
    component.startHour = 10;
    component.endHour = 12;

    component.submit();

    expect(serviceSpy.addExecutedOperation).toHaveBeenCalled();
  });

  it('should toggle loading state during submit', () => {
    const subj = new Subject<any>();
    serviceSpy.listAll.and.returnValue(of([{ id: '1', status: 'in_progress' } as any]));
    serviceSpy.addExecutedOperation.and.returnValue(subj.asObservable());

    fixture.detectChanges();

    component.vveId = '1';
    component.mode = 'planned';
    component.operationPlanId = 'OPL-1';

    component.submit();
    expect(component.loading).toBeTrue();

    subj.next({});
    subj.complete();

    expect(component.loading).toBeFalse();
  });

  it('should show error alert on failure', () => {
    const swalSpy = spyOn(Swal, 'fire').and.callThrough();

    serviceSpy.listAll.and.returnValue(of([{ id: '1', status: 'in_progress' } as any]));
    serviceSpy.addExecutedOperation.and.returnValue(throwError(() => ({ error: { message: 'Nope' } })));

    fixture.detectChanges();

    component.vveId = '1';
    component.mode = 'planned';
    component.operationPlanId = 'OPL-1';

    component.submit();

    expect(swalSpy).toHaveBeenCalled();
  });
});
