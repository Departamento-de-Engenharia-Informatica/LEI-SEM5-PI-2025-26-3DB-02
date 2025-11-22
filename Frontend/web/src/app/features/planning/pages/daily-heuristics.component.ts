import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PlanningService } from '../services/planning.service';
import { DailyPlanDto } from '../models/planning.dto';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-daily-schedule-heuristics',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './daily-heuristics.component.html',
  styleUrls: ['./daily-heuristics.component.scss'],
})
export class DailyScheduleHeuristicsComponent {
  private service = inject(PlanningService);
  public form: FormGroup;
  public loading: boolean = false;
  public error: string | null = null;
  public success: string | null = null;
  public dailyPlan: DailyPlanDto | null = null;

  constructor(private fb: FormBuilder) {
    this.form = this.fb.group({
      date: ['', Validators.required],
    });
  }

  submit() {
    if (this.form.invalid) {
      this.error = 'Please provide a valid date.';
      return;
    }

    const date = this.form.value.date;

    this.loading = true;
    this.error = null;
    this.success = null;

    this.service.computeDailyScheduleHeuristics(date).subscribe({
      next: (data) => {
        this.loading = false;
        this.dailyPlan = data;
        this.success = 'Heuristic daily schedule computed successfully.';
      },
      error: (err) => {
        this.loading = false;
        this.error = 'Error calculating heuristic daily schedule.';
      },
    });
  }
}
