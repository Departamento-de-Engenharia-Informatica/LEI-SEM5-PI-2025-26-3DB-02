import {Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PlanningService } from '../services/planning.service';
import { DailyPlanDto } from '../models/planning.dto';
import {FormBuilder, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';

@Component({
  selector: 'app-daily-schedule',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './daily.component.html',
  styleUrls: ['./daily.component.scss']
})
export class DailyScheduleComponent {
  private service = inject(PlanningService);
  public form: FormGroup;
  public loading: boolean = false;
  public error: string | null = null;
  public success: string | null = null;
  public dailyPlan: DailyPlanDto | null = null;
  public processingTimeMs: number | null = null;

  constructor(private fb: FormBuilder) {
    this.form = this.fb.group({
      date: ['', Validators.required],
    });
  }

  public formatWarning(text: string): string {
    return text.replace(/-/g, '').trim();
  }

  submit() {
    if (this.form.invalid) {
      this.error = 'Please provide a valid date.';
      return;
    }
    const startTime = performance.now();
    const date = this.form.value.date;

    this.loading = true;
    this.error = null;
    this.success = null;

    this.service.computeDailySchedule(date).subscribe({
      next: (data) => {
        const endTime = performance.now();
        this.processingTimeMs = Math.round(endTime - startTime);
        this.loading = false;
        this.dailyPlan = data;
        this.success = 'Daily schedule computed successfully.';
      },
      error: (err) => {
        this.loading = false;
        this.error = 'Error calculating daily schedule.';
      },
    });
  }
}
