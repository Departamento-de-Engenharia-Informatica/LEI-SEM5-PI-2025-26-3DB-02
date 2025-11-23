import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { of, throwError } from 'rxjs';

import { DailyScheduleHeuristicsComponent } from './daily-heuristics.component';
import { PlanningService } from '../services/planning.service';
import { FormBuilder } from '@angular/forms';
import { DailyPlanDto } from '../models/planning.dto';

describe('DailyScheduleHeuristicsComponent', () => {
  let component: DailyScheduleHeuristicsComponent;
  let fixture: ComponentFixture<DailyScheduleHeuristicsComponent>;
  let planningService: jasmine.SpyObj<PlanningService>;

  beforeEach(async () => {
    const planningServiceSpy = jasmine.createSpyObj('PlanningService', [
      'computeDailyScheduleHeuristics'
    ]);

    await TestBed.configureTestingModule({
      // ✅ Standalone component goes in imports, NOT declarations
      imports: [DailyScheduleHeuristicsComponent, HttpClientTestingModule],
      providers: [
        { provide: PlanningService, useValue: planningServiceSpy },
        FormBuilder
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(DailyScheduleHeuristicsComponent);
    component = fixture.componentInstance;
    planningService = TestBed.inject(PlanningService) as jasmine.SpyObj<PlanningService>;
    fixture.detectChanges();
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should submit the form and call computeDailyHeuristics', () => {
    const mockResponse: DailyPlanDto = {
      date: '2025-11-21',
      totalDelayMinutes: 0,
      scheduledVessels: 10,
      assignments: [],
      warnings: []
    };

    planningService.computeDailyScheduleHeuristics.and.returnValue(of(mockResponse));

    component.form.controls['date'].setValue('2025-11-21');
    component.submit();
    fixture.detectChanges();

    expect(planningService.computeDailyScheduleHeuristics)
      .toHaveBeenCalledWith('2025-11-21');
    expect(component.dailyPlan).toEqual(mockResponse);
    expect(component.success).toBe('Heuristic daily schedule computed successfully.');
    expect(component.error).toBeNull();
  });

  it('should handle error when computeDailyHeuristics fails', () => {
    const expectedErrorMessage = 'Error calculating heuristic daily schedule.'; // what component sets

    planningService.computeDailyScheduleHeuristics.and.returnValue(
      // RxJS 7+ factory form
      throwError(() => new Error('backend boom'))
    );

    component.form.controls['date'].setValue('2025-11-21');
    component.submit();
    fixture.detectChanges();

    // component ignores actual error object and sets fixed message
    expect(component.error).toBe(expectedErrorMessage);
    expect(component.loading).toBeFalse();
    expect(component.success).toBeNull();
  });
});
