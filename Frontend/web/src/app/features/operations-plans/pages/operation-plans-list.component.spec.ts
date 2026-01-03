// operation-plans-list.component.spec.ts
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import Swal from 'sweetalert2';

import { OperationPlansListComponent } from './operation-plans-list.component';
import { OperationsPlansService } from '../services/operation-plans.service';

describe('OperationPlansListComponent', () => {
  let fixture: ComponentFixture<OperationPlansListComponent>;
  let component: OperationPlansListComponent;

  const svc = jasmine.createSpyObj('OperationsPlansService', ['listOperationPlans']);

  beforeEach(async () => {
    spyOn(Swal, 'fire').and.returnValue(Promise.resolve({} as any));

    await TestBed.configureTestingModule({
      imports: [OperationPlansListComponent],
      providers: [{ provide: OperationsPlansService, useValue: svc }]
    })
      .overrideComponent(OperationPlansListComponent, { set: { template: '' } })
      .compileComponents();

    fixture = TestBed.createComponent(OperationPlansListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  beforeEach(() => {
    svc.listOperationPlans.calls.reset();
    (Swal.fire as any).calls.reset();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('onSearch should do nothing if startDate or endDate missing', () => {
    component.startDate = '';
    component.endDate = '';
    component.onSearch();

    expect(svc.listOperationPlans).not.toHaveBeenCalled();

    component.startDate = '2025-12-25';
    component.endDate = '';
    component.onSearch();

    expect(svc.listOperationPlans).not.toHaveBeenCalled();
  });

  it('onSearch should call listOperationPlans and set plans on success', () => {
    const mock = [
      { id: 'OP-1', targetDay: '2025-12-25', plans: [] },
      { id: 'OP-2', targetDay: '2025-12-26', plans: [] }
    ] as any;

    svc.listOperationPlans.and.returnValue(of(mock));

    component.startDate = '2025-12-25';
    component.endDate = '2025-12-26';

    component.onSearch();

    expect(svc.listOperationPlans).toHaveBeenCalledWith('2025-12-25', '2025-12-26');
    expect(component.loading).toBeFalse();
    expect(component.plans).toEqual(mock);
    expect(Swal.fire).toHaveBeenCalled();
  });

  it('onSearch should show error alert on failure', () => {
    svc.listOperationPlans.and.returnValue(throwError(() => ({ error: { message: 'Boom' } })));

    component.startDate = '2025-12-25';
    component.endDate = '2025-12-26';

    component.onSearch();

    expect(component.loading).toBeFalse();
    expect(Swal.fire).toHaveBeenCalled();
  });

  it('reset should clear dates and plans', () => {
    component.startDate = 'x';
    component.endDate = 'y';
    component.plans = [{ id: 'OP-1' } as any];

    component.reset();

    expect(component.startDate).toBe('');
    expect(component.endDate).toBe('');
    expect(component.plans).toEqual([]);
  });

  it('formatDelay should format minutes', () => {
    expect(component.formatDelay(5)).toBe('5m');
    expect(component.formatDelay(60)).toBe('1h');
    expect(component.formatDelay(61)).toBe('1h 1m');
    expect(component.formatDelay(120)).toBe('2h');
    expect(component.formatDelay(121)).toBe('2h 1m');
  });

  it('getStatusClass should map status to class', () => {
    expect(component.getStatusClass('SCHEDULED')).toBe('badge-status scheduled');
    expect(component.getStatusClass('STARTED')).toBe('badge-status started');
    expect(component.getStatusClass('COMPLETED')).toBe('badge-status completed');
    expect(component.getStatusClass('DELAYED')).toBe('badge-status delayed');
    expect(component.getStatusClass('OTHER')).toBe('badge-status muted');
  });
});
