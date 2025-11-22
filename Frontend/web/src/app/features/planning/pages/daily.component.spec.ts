import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DailyScheduleComponent } from './daily.component';
import { PlanningService } from '../services/planning.service';
import { FormBuilder } from '@angular/forms';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { of, throwError } from 'rxjs';
import { DailyPlanDto } from '../models/planning.dto';

describe('DailyScheduleComponent', () => {
  let component: DailyScheduleComponent;
  let fixture: ComponentFixture<DailyScheduleComponent>;
  let planningService: jasmine.SpyObj<PlanningService>;

  beforeEach(async () => {
    const planningServiceSpy = jasmine.createSpyObj('PlanningService', ['computeDailySchedule']);

    await TestBed.configureTestingModule({
      declarations: [DailyScheduleComponent],
      imports: [HttpClientTestingModule],
      providers: [
        { provide: PlanningService, useValue: planningServiceSpy },
        FormBuilder
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(DailyScheduleComponent);
    component = fixture.componentInstance;
    planningService = TestBed.inject(PlanningService) as jasmine.SpyObj<PlanningService>;
    fixture.detectChanges();
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should submit the form and call computeDailySchedule', () => {
    const mockResponse: DailyPlanDto = {
      date: '2025-11-21',
      totalDelayMinutes: 0,
      scheduledVessels: 10,
      assignments: [],
      warnings: []
    };

    planningService.computeDailySchedule.and.returnValue(of(mockResponse));
    component.form.controls['date'].setValue('2025-11-21');
    component.submit();
    fixture.detectChanges();

    expect(planningService.computeDailySchedule).toHaveBeenCalledWith('2025-11-21');
    expect(component.dailyPlan).toEqual(mockResponse);
    expect(component.success).toBe('Daily schedule computed successfully.');
  });

  it('should handle error when computeDailySchedule fails', () => {
    const errorMessage = 'Error calculating daily schedule.';
    planningService.computeDailySchedule.and.returnValue(throwError(errorMessage));
    component.form.controls['date'].setValue('2025-11-21');
    component.submit();
    fixture.detectChanges();

    expect(component.error).toBe(errorMessage);
  });
});


