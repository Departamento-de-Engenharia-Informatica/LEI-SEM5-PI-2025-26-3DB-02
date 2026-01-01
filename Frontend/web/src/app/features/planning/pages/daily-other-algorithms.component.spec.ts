import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { of, throwError } from 'rxjs';

import { DailyOtherAlgorithmsComponent } from './daily-other-algorithms.component';
import { PlanningService } from '../services/planning.service';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { DailyPlanDto } from '../models/planning.dto';

describe('DailyOtherAlgorithmsComponent', () => {
  let component: DailyOtherAlgorithmsComponent;
  let fixture: ComponentFixture<DailyOtherAlgorithmsComponent>;
  let planningService: jasmine.SpyObj<PlanningService>;

  const mockResponse: DailyPlanDto = {
    date: '2026-01-01',
    totalDelayMinutes: 0,
    scheduledVessels: 10,
    assignments: [],
    warnings: []
  };

  beforeEach(async () => {
    const planningServiceSpy = jasmine.createSpyObj('PlanningService', [
      'computeDailyScheduleHeuristics',
      'computeDailyMultipleResources',
      'computeDailyGenetic'
    ]);

    await TestBed.configureTestingModule({
      imports: [
        DailyOtherAlgorithmsComponent,
        HttpClientTestingModule,
        ReactiveFormsModule
      ],
      providers: [
        { provide: PlanningService, useValue: planningServiceSpy },
        FormBuilder
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(DailyOtherAlgorithmsComponent);
    component = fixture.componentInstance;
    planningService = TestBed.inject(PlanningService) as jasmine.SpyObj<PlanningService>;
    fixture.detectChanges();
  });

  it('should submit and call computeDailyHeuristics', () => {
    planningService.computeDailyScheduleHeuristics.and.returnValue(of(mockResponse));

    component.form.patchValue({ date: '2026-01-01', algorithm: 'heuristics' });
    component.submit();
    fixture.detectChanges();

    expect(planningService.computeDailyScheduleHeuristics).toHaveBeenCalledWith('2026-01-01');
    expect(component.success).toBe('Schedule computed successfully using heuristics algorithm.');
  });

  it('should submit and call computeDailyMultipleResources', () => {
    planningService.computeDailyMultipleResources.and.returnValue(of(mockResponse));

    component.form.patchValue({ date: '2026-01-01', algorithm: 'multiple' });
    component.submit();
    fixture.detectChanges();

    expect(planningService.computeDailyMultipleResources).toHaveBeenCalledWith('2026-01-01');
    expect(component.success).toBe('Schedule computed successfully using multiple algorithm.');
  });

  it('should submit and call computeDailyGenetic', () => {
    planningService.computeDailyGenetic.and.returnValue(of(mockResponse));

    component.form.patchValue({ date: '2026-01-01', algorithm: 'genetic' });
    component.submit();
    fixture.detectChanges();

    expect(planningService.computeDailyGenetic).toHaveBeenCalledWith('2026-01-01');
    expect(component.success).toBe('Schedule computed successfully using genetic algorithm.');
  });

  it('should handle error with the correct message', () => {
    planningService.computeDailyScheduleHeuristics.and.returnValue(
      throwError(() => new Error('API Error'))
    );

    component.form.patchValue({ date: '2026-01-01', algorithm: 'heuristics' });
    component.submit();
    fixture.detectChanges();

    expect(component.error).toBe('Error calculating schedule with heuristics.');
    expect(component.loading).toBeFalse();
  });
});
