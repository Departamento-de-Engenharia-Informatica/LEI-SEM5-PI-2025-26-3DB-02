// preview.component.spec.ts
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import Swal from 'sweetalert2';

import { OperationPlansPreviewComponent } from './preview.component';
import { OperationsPlansService } from '../services/operation-plans.service';

describe('OperationPlansPreviewComponent', () => {
  let fixture: ComponentFixture<OperationPlansPreviewComponent>;
  let component: OperationPlansPreviewComponent;

  const svc = jasmine.createSpyObj('OperationsPlansService', ['preview']);

  beforeEach(async () => {
    spyOn(Swal, 'fire').and.returnValue(Promise.resolve({} as any));

    await TestBed.configureTestingModule({
      imports: [OperationPlansPreviewComponent],
      providers: [{ provide: OperationsPlansService, useValue: svc }]
    })
      .overrideComponent(OperationPlansPreviewComponent, { set: { template: '' } })
      .compileComponents();

    fixture = TestBed.createComponent(OperationPlansPreviewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  beforeEach(() => {
    svc.preview.calls.reset();
    (Swal.fire as any).calls.reset();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('onPreview should do nothing if date missing', () => {
    component.date = '';
    component.algorithm = 'daily';

    component.onPreview();

    expect(svc.preview).not.toHaveBeenCalled();
  });

  it('onPreview should call preview and set data on success', () => {
    const mock = {
      id: 'OP-1',
      targetDay: '2025-12-25',
      plans: [{ id: 'X' }]
    } as any;

    svc.preview.and.returnValue(of(mock));

    component.date = '2025-12-25';
    component.algorithm = 'daily';

    component.onPreview();

    expect(svc.preview).toHaveBeenCalledWith({ date: '2025-12-25', algorithm: 'daily' });
    expect(component.loading).toBeFalse();
    expect(component.data).toEqual(mock);
    expect(Swal.fire).toHaveBeenCalled();
  });

  it('onPreview should show error alert on failure', () => {
    svc.preview.and.returnValue(throwError(() => ({ error: { message: 'Fail' } })));

    component.date = '2025-12-25';
    component.algorithm = 'daily';

    component.onPreview();

    expect(component.loading).toBeFalse();
    expect(Swal.fire).toHaveBeenCalled();
  });

  it('reset should clear fields', () => {
    component.date = '2025-12-25';
    component.algorithm = 'heuristics';
    component.data = { id: 'OP-1' } as any;

    component.reset();

    expect(component.date).toBe('');
    expect(component.algorithm).toBe('daily');
    expect(component.data).toBeNull();
  });

  it('trackByPlanId should return plan id', () => {
    const p = { id: 'P-1' } as any;
    expect(component.trackByPlanId(0, p)).toBe('P-1');
  });

  it('getStatusClass should map status to class', () => {
    expect(component.getStatusClass('SCHEDULED')).toBe('badge-status scheduled');
    expect(component.getStatusClass('STARTED')).toBe('badge-status started');
    expect(component.getStatusClass('COMPLETED')).toBe('badge-status completed');
    expect(component.getStatusClass('DELAYED')).toBe('badge-status delayed');
    expect(component.getStatusClass('OTHER')).toBe('badge-status muted');
  });
});
