// operation-plan-update.component.spec.ts
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import Swal from 'sweetalert2';

import { OperationPlanUpdateComponent } from './operation-plan-update.component';
import { OperationsPlansService } from '../services/operation-plans.service';

describe('OperationPlanUpdateComponent', () => {
  let fixture: ComponentFixture<OperationPlanUpdateComponent>;
  let component: OperationPlanUpdateComponent;

  const svc = jasmine.createSpyObj('OperationsPlansService', [
    'listAllOperationPlans',
    'updateOperationPlan'
  ]);

  beforeEach(async () => {
    spyOn(Swal, 'fire').and.returnValue(Promise.resolve({} as any));

    await TestBed.configureTestingModule({
      imports: [OperationPlanUpdateComponent],
      providers: [{ provide: OperationsPlansService, useValue: svc }]
    })
      .overrideComponent(OperationPlanUpdateComponent, { set: { template: '' } })
      .compileComponents();

    fixture = TestBed.createComponent(OperationPlanUpdateComponent);
    component = fixture.componentInstance;
  });

  beforeEach(() => {
    svc.listAllOperationPlans.calls.reset();
    svc.updateOperationPlan.calls.reset();
    (Swal.fire as any).calls.reset();
  });

  it('should create', () => {
    svc.listAllOperationPlans.and.returnValue(of([] as any));
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  it('should load operation plans on init and fill operationPlanIds', () => {
    const mockPlans = [
      { id: 'OP-1', plans: [{ vvnId: 'VVN-1' }, { vvnId: 'VVN-2' }] },
      { id: 'OP-2', plans: [{ vvnId: 'VVN-9' }] }
    ] as any;

    svc.listAllOperationPlans.and.returnValue(of(mockPlans));
    fixture.detectChanges();

    expect(svc.listAllOperationPlans).toHaveBeenCalled();
    expect(component.operationPlans.length).toBe(2);
    expect(component.operationPlanIds).toEqual(['OP-1', 'OP-2']);
  });

  it('onPlanChange should update vvnIds for selected plan and reset vvnId', () => {
    component.operationPlans = [
      { id: 'OP-1', plans: [{ vvnId: 'VVN-1' }, { vvnId: 'VVN-2' }] },
      { id: 'OP-2', plans: [{ vvnId: 'VVN-9' }] }
    ] as any;

    component.vvnId = 'VVN-OLD';
    component.vvnIds = ['X'];

    component.onPlanChange('OP-2');

    expect(component.operationalPlanId).toBe('OP-2');
    expect(component.vvnId).toBe('');
    expect(component.vvnIds).toEqual(['VVN-9']);
  });

  it('onPlanChange should clear vvnIds when plan not found', () => {
    component.operationPlans = [
      { id: 'OP-1', plans: [{ vvnId: 'VVN-1' }] }
    ] as any;

    component.onPlanChange('OP-404');

    expect(component.operationalPlanId).toBe('OP-404');
    expect(component.vvnId).toBe('');
    expect(component.vvnIds).toEqual([]);
  });

  it('submit should show warning and not call update when missing required fields', () => {
    svc.listAllOperationPlans.and.returnValue(of([] as any));
    fixture.detectChanges();

    component.operationalPlanId = '';
    component.vvnId = '';
    component.reasonForChange = '';

    component.submit();

    expect(Swal.fire).toHaveBeenCalled();
    expect(svc.updateOperationPlan).not.toHaveBeenCalled();
    expect(component.loading).toBeFalse();
  });

  it('submit should call updateOperationPlan and show success on success', () => {
    svc.listAllOperationPlans.and.returnValue(of([] as any));
    svc.updateOperationPlan.and.returnValue(of({} as any));
    fixture.detectChanges();

    component.operationalPlanId = 'OP-1';
    component.vvnId = 'VVN-1';
    component.reasonForChange = 'Because...';
    component.changes = { startHour: 8, endHour: 10, dockId: 'D-1', craneId: 'C-1' };

    component.submit();

    expect(svc.updateOperationPlan).toHaveBeenCalledWith('OP-1', 'VVN-1', jasmine.objectContaining({
      reasonForChange: 'Because...',
      startHour: 8,
      endHour: 10,
      dockId: 'D-1',
      craneId: 'C-1'
    }));

    expect(component.loading).toBeFalse();
    expect(Swal.fire).toHaveBeenCalled();
  });

  it('submit should show error alert on failure', () => {
    svc.listAllOperationPlans.and.returnValue(of([] as any));
    svc.updateOperationPlan.and.returnValue(throwError(() => ({ error: { message: 'Fail' } })));
    fixture.detectChanges();

    component.operationalPlanId = 'OP-1';
    component.vvnId = 'VVN-1';
    component.reasonForChange = 'Reason';

    component.submit();

    expect(component.loading).toBeFalse();
    expect(Swal.fire).toHaveBeenCalled();
  });

  it('reset should clear fields and changes', () => {
    component.operationalPlanId = 'OP-1';
    component.vvnId = 'VVN-1';
    component.vvnIds = ['VVN-1'];
    component.reasonForChange = 'R';
    component.changes = { startHour: 1, endHour: 2, dockId: 'D', craneId: 'C' };

    component.reset();

    expect(component.operationalPlanId).toBe('');
    expect(component.vvnId).toBe('');
    expect(component.vvnIds).toEqual([]);
    expect(component.reasonForChange).toBe('');
    expect(component.changes).toEqual({ startHour: null, endHour: null, dockId: '', craneId: '' });
  });
});
