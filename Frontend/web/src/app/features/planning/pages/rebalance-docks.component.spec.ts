import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { of, throwError } from 'rxjs';
import { RebalanceDocksComponent } from './rebalance-docks.component';
import { PlanningService } from '../services/planning.service';
import { RebalanceResultDto } from '../models/planning.dto';
import {provideHttpClient} from '@angular/common/http';
import {provideHttpClientTesting} from '@angular/common/http/testing';

describe('RebalanceDocksComponent', () => {
  let component: RebalanceDocksComponent;
  let fixture: ComponentFixture<RebalanceDocksComponent>;
  let planningServiceMock: any;

  const mockResult: RebalanceResultDto = {
    performance_report: {
      initial_congestion_score: 100,
      optimized_congestion_score: 80,
      improvement_points: 20,
      efficiency_gain_percent: 20,
      status: 'Success'
    },
    rebalance_actions: ['Visit-001: MOVE from Dock-1 to Dock-2. Reason: Test.'],
    proposed_assignments: [
      { visitId: 'Visit-001', vesselImo: '123', initialDock: 'Dock-1', proposedDock: 'Dock-2' }
    ]
  };

  beforeEach(async () => {
    planningServiceMock = jasmine.createSpyObj('PlanningService', ['computeDockRebalance']);

    await TestBed.configureTestingModule({
      imports: [RebalanceDocksComponent, ReactiveFormsModule],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: PlanningService, useValue: planningServiceMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(RebalanceDocksComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should have an invalid form when empty', () => {
    expect(component.form.valid).toBeFalsy();
  });

  it('should enable submit button when date is provided', () => {
    const dateInput = component.form.controls['date'];
    dateInput.setValue('2025-12-19');
    expect(component.form.valid).toBeTruthy();
  });

  it('should show success message and result when service call is successful', () => {
    planningServiceMock.computeDockRebalance.and.returnValue(of(mockResult));

    component.form.controls['date'].setValue('2025-12-19');
    component.submit();

    expect(component.loading).toBeFalse();
    expect(component.result).toEqual(mockResult);
    expect(component.success).toContain('successfully');
    expect(component.error).toBeNull();
  });

  it('should show error message when service call fails', () => {
    planningServiceMock.computeDockRebalance.and.returnValue(throwError(() => new Error('API Error')));

    component.form.controls['date'].setValue('2025-12-19');
    component.submit();

    expect(component.loading).toBeFalse();
    expect(component.result).toBeNull();
    expect(component.error).toContain('Error generating');
  });

  it('should set loading to true while submitting', () => {
    planningServiceMock.computeDockRebalance.and.returnValue(of(mockResult));

    component.form.controls['date'].setValue('2025-12-19');
    component.submit();

    expect(planningServiceMock.computeDockRebalance).toHaveBeenCalledWith('2025-12-19');
  });
});
