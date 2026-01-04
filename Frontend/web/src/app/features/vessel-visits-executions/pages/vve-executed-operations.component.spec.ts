import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { of, throwError, Subject } from 'rxjs';
import Swal from 'sweetalert2';

import { VveExecutedOperationsComponent } from './vve-executed-operations.component';
import { VesselVisitExecutionService } from '../services/vessel-visit-execution.service';
import { OperationsPlansService } from '../../operations-plans/services/operation-plans.service';

describe('VveExecutedOperationsComponent', () => {
  let component: VveExecutedOperationsComponent;
  let fixture: ComponentFixture<VveExecutedOperationsComponent>;

  let vveSpy: jasmine.SpyObj<VesselVisitExecutionService>;
  let opSpy: jasmine.SpyObj<OperationsPlansService>;

  beforeEach(async () => {
    vveSpy = jasmine.createSpyObj('VesselVisitExecutionService', [
      'listAll',
      'getParentOperationPlan',
      'addExecutedOperation'
    ]);

    opSpy = jasmine.createSpyObj('OperationsPlansService', [
      'updatePlanItem'
    ]);

    await TestBed.configureTestingModule({
      imports: [VveExecutedOperationsComponent, FormsModule],
    })
      .overrideComponent(VveExecutedOperationsComponent, {
        set: {
          providers: [
            { provide: VesselVisitExecutionService, useValue: vveSpy },
            { provide: OperationsPlansService, useValue: opSpy },
          ]
        }
      })
      .compileComponents();

    fixture = TestBed.createComponent(VveExecutedOperationsComponent);
    component = fixture.componentInstance;
  });

  it('should load in progress VVEs on init', () => {
    vveSpy.listAll.and.returnValue(of([
      { id: '1', status: 'in_progress' } as any,
      { id: '2', status: 'completed' } as any
    ]));

    fixture.detectChanges();

    expect(component.vves.length).toBe(1);
    expect(component.vves[0].id).toBe('1');
  });

  it('should show info alert when no in progress VVEs exist', () => {
    const swalSpy = spyOn(Swal, 'fire').and.callThrough();

    vveSpy.listAll.and.returnValue(of([
      { id: '2', status: 'completed' } as any
    ]));

    fixture.detectChanges();

    expect(component.vves.length).toBe(0);
    expect(swalSpy).toHaveBeenCalledWith(jasmine.objectContaining({ icon: 'info' }));
  });

  it('should handle listAll error', () => {
    const swalSpy = spyOn(Swal, 'fire').and.callThrough();

    vveSpy.listAll.and.returnValue(throwError(() => ({ error: { message: 'Boom' } })));

    fixture.detectChanges();

    expect(swalSpy).toHaveBeenCalledWith(jasmine.objectContaining({ icon: 'error' }));
  });

  it('onVveChange should clear plan and rows and load parent plan', () => {
    component.vves = [{ id: 'VVE-1', vvnId: 'VVN-1', status: 'in_progress' } as any];
    component.selectedVveId = 'VVE-1';

    component.parentPlan = { id: { value: 'OPL-OLD' } } as any;
    component.rows = [{ plannedOperationId: 'PN-X' } as any];

    vveSpy.getParentOperationPlan.and.returnValue(of({
      id: { value: 'OPL-1' },
      props: {
        plans: [
          { id: { value: 'PN-1' }, props: { vvnId: 'VVN-1', dockId: 'D', craneId: 'C', staffIds: [] } }
        ]
      }
    } as any));

    component.onVveChange();

    expect(vveSpy.getParentOperationPlan).toHaveBeenCalledWith('VVE-1');
  });



  it('should toggle loading state during submit like flows', () => {
    const subj = new Subject<any>();

    vveSpy.listAll.and.returnValue(of([{ id: 'VVE-1', status: 'in_progress' } as any]));
    vveSpy.getParentOperationPlan.and.returnValue(subj.asObservable());

    fixture.detectChanges();

    component.selectedVveId = 'VVE-1';
    component.loadParentPlan();
    expect(component.loading).toBeTrue();

    subj.next({ id: { value: 'OPL-1' }, props: { plans: [] } });
    subj.complete();

    expect(component.loading).toBeFalse();
  });
});
