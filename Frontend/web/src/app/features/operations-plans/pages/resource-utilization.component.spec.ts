import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { ResourceUtilizationComponent } from './resource-utilization.component';
import { FormsModule } from '@angular/forms';
import { of, throwError } from 'rxjs';
import Swal from 'sweetalert2';
import {OperationsPlansService} from '../services/operation-plans.service';

describe('ResourceUtilizationComponent', () => {
  let component: ResourceUtilizationComponent;
  let fixture: ComponentFixture<ResourceUtilizationComponent>;
  let serviceSpy: jasmine.SpyObj<OperationsPlansService>;

  const mockResult = {
    resourceId: 'RES-01',
    resourceType: 'crane',
    period: { start: '2025-12-20', end: '2025-12-29' },
    totalAllocatedHours: 10,
    numberOfOperations: 1,
    operationPlansIdList: ['OPL-1'],
    associatedPlans: [
      {
        operationId: 'PN-1',
        targetDay: '2025-12-20',
        startHour: 10,
        endHour: 12,
        status: 'SCHEDULED'
      }
    ],
    vvnIdsAssociated: ['VVN-1']
  };

  beforeEach(async () => {
    const spy = jasmine.createSpyObj('OperationsPlansService', ['getUtilization']);

    await TestBed.configureTestingModule({
      imports: [ResourceUtilizationComponent, FormsModule],
      providers: [
        { provide: OperationsPlansService, useValue: spy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ResourceUtilizationComponent);
    component = fixture.componentInstance;
    serviceSpy = TestBed.inject(OperationsPlansService) as jasmine.SpyObj<OperationsPlansService>;

    spyOn(Swal, 'fire').and.returnValue(Promise.resolve({} as any));
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should not call service if form is invalid', () => {
    component.resourceId = '';
    component.onAnalyze();
    expect(serviceSpy.getUtilization).not.toHaveBeenCalled();
  });

  it('should call service and show success alert on success', fakeAsync(() => {
    component.resourceId = 'RES-01';
    component.startDate = '2025-12-20';
    component.endDate = '2025-12-29';
    serviceSpy.getUtilization.and.returnValue(of(mockResult as any));
    component.onAnalyze();

    expect(serviceSpy.getUtilization).toHaveBeenCalled();
    tick();

    expect(component.loading).toBeFalse();
    expect(component.result).toEqual(mockResult as any);
    expect(Swal.fire).toHaveBeenCalledWith(jasmine.objectContaining({
      icon: 'success',
      title: 'Analysis Complete'
    }));
  }));

  it('should show error alert when service fails', fakeAsync(() => {
    component.resourceId = 'RES-01';
    component.startDate = '2025-12-20';
    component.endDate = '2025-12-29';

    serviceSpy.getUtilization.and.returnValue(throwError(() => ({
      error: { message: 'API Error' }
    })));

    component.onAnalyze();
    tick();

    expect(component.loading).toBeFalse();
    expect(component.result).toBeNull();
    expect(Swal.fire).toHaveBeenCalledWith(jasmine.objectContaining({
      title: 'Analysis Error',
      icon: 'error'
    }));
  }));

  it('should reset filters and results', () => {
    component.resourceId = 'RES-01';
    component.result = mockResult as any;

    component.resetFilters();

    expect(component.resourceId).toBe('');
    expect(component.result).toBeNull();
  });

  it('should correctly format the schedule string', () => {
    const plan = {
      targetDay: '2025-12-20',
      startHour: 10,
      endHour: 14
    };

    const formatted = component.formatSchedule(plan as any);
    expect(formatted).toContain('10:00');
    expect(formatted).toContain('14:00');
  });

  it('should return correct status classes', () => {
    expect(component.getStatusClass('SCHEDULED')).toBe('badge-status scheduled');
    expect(component.getStatusClass('DELAYED')).toBe('badge-status delayed');
    expect(component.getStatusClass('UNKNOWN')).toBe('badge-status muted');
  });
});
