import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import Swal from 'sweetalert2';

import { VveCreateComponent } from './vve-create.component';
import { VesselVisitExecutionService } from '../services/vessel-visit-execution.service';
import { OperationsPlansService } from '../../operations-plans/services/operation-plans.service';

describe('VveCreateComponent', () => {
  let fixture: ComponentFixture<VveCreateComponent>;
  let component: VveCreateComponent;

  const vveSvc = jasmine.createSpyObj('VesselVisitExecutionService', ['create']);
  const plansSvc = jasmine.createSpyObj('OperationsPlansService', ['listAllOperationPlans']);

  beforeEach(async () => {
    spyOn(Swal, 'fire').and.returnValue(Promise.resolve({} as any));

    await TestBed.configureTestingModule({
      imports: [VveCreateComponent],
      providers: [
        { provide: VesselVisitExecutionService, useValue: vveSvc },
        { provide: OperationsPlansService, useValue: plansSvc },
      ]
    })
      .overrideComponent(VveCreateComponent, { set: { template: '' } })
      .compileComponents();

    fixture = TestBed.createComponent(VveCreateComponent);
    component = fixture.componentInstance;
  });

  beforeEach(() => {
    vveSvc.create.calls.reset();
    plansSvc.listAllOperationPlans.calls.reset();
    (Swal.fire as any).calls.reset();
  });

  it('should create', () => {
    plansSvc.listAllOperationPlans.and.returnValue(of([] as any));
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  it('should load operation plans on init and set plan IDs', () => {
    const mockPlans = [
      { id: 'OP-1', plans: [{ vvnId: 'VVN-1', vesselId: 'VES-1', dockId: 'D-1' }] },
      { id: 'OP-2', plans: [{ vvnId: 'VVN-2', vesselId: 'VES-2', dockId: 'D-2' }] },
    ] as any;

    plansSvc.listAllOperationPlans.and.returnValue(of(mockPlans));
    fixture.detectChanges();

    expect(plansSvc.listAllOperationPlans).toHaveBeenCalled();
    expect(component.operationPlans.length).toBe(2);
    expect(component.operationPlanIds).toEqual(['OP-1', 'OP-2']);
  });

  it('onPlanChange should update vvnIds for selected plan', () => {
    component.operationPlans = [
      { id: 'OP-1', plans: [{ vvnId: 'VVN-1' }, { vvnId: 'VVN-2' }] },
      { id: 'OP-2', plans: [{ vvnId: 'VVN-9' }] },
    ] as any;

    component.onPlanChange('OP-2');

    expect(component.operationalPlanId).toBe('OP-2');
    expect(component.vvnIds).toEqual(['VVN-9']);
    expect(component.vvnId).toBe('');
  });

  it('onVvnChange should autofill vesselId and actualDockId when VVN exists', () => {
    component.operationPlans = [
      {
        id: 'OP-1',
        plans: [
          { vvnId: 'VVN-1', vesselId: 'VES-123', dockId: 'D-7' }
        ]
      }
    ] as any;

    component.operationalPlanId = 'OP-1';
    component.onVvnChange('VVN-1');

    expect(component.vvnId).toBe('VVN-1');
    expect(component.vesselId).toBe('VES-123');
    expect(component.actualDockId).toBe('D-7');
    expect(component.impactsOperations).toBeTrue();
  });

  it('onVvnChange should clear vesselId and actualDockId when VVN not found', () => {
    component.operationPlans = [
      { id: 'OP-1', plans: [{ vvnId: 'VVN-1', vesselId: 'VES-123', dockId: 'D-7' }] }
    ] as any;

    component.operationalPlanId = 'OP-1';
    component.vesselId = 'X';
    component.actualDockId = 'Y';

    component.onVvnChange('VVN-404');

    expect(component.vesselId).toBe('');
    expect(component.actualDockId).toBe('');
  });

  it('should call create and reset form on success', () => {
    vveSvc.create.and.returnValue(of({ id: 'VVE-1', status: 'IN_PROGRESS' } as any));
    plansSvc.listAllOperationPlans.and.returnValue(of([] as any));
    fixture.detectChanges();

    component.operationalPlanId = 'OP-1';
    component.vvnId = 'VVN-1';
    component.vesselId = 'VES-1';
    component.actualDockId = 'D-1';
    component.arrivalTime = '2025-12-25T08:30';
    component.impactsOperations = true;

    component.onCreate();

    expect(vveSvc.create).toHaveBeenCalledWith({
      vvnId: 'VVN-1',
      vesselId: 'VES-1',
      actualArrivalTime: new Date('2025-12-25T08:30').toISOString(),
      actualDockId: 'D-1',
      impactsOperations: true
    });
    expect(component.loading).toBeFalse();
    expect(component.vvnId).toBe('');
    expect(component.vesselId).toBe('');
    expect(component.actualDockId).toBe('');
    expect(component.impactsOperations).toBeFalse();
    expect(component.arrivalTime).toBe('');
  });

  it('should show error alert on create failure', () => {
    vveSvc.create.and.returnValue(throwError(() => ({ error: { message: 'Fail' } })));
    plansSvc.listAllOperationPlans.and.returnValue(of([] as any));
    fixture.detectChanges();

    component.operationalPlanId = 'OP-1';
    component.vvnId = 'VVN-1';
    component.vesselId = 'VES-1';
    component.actualDockId = 'D-1';
    component.arrivalTime = '2025-12-25T08:30';
    component.impactsOperations = true;

    component.onCreate();

    expect(Swal.fire).toHaveBeenCalled();
    expect(component.loading).toBeFalse();
  });
});
