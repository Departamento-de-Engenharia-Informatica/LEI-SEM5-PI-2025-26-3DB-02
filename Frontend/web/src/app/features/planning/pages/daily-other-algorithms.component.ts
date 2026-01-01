import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PlanningService } from '../services/planning.service';
import { DailyPlanDto } from '../models/planning.dto';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import {Observable} from 'rxjs';

@Component({
  selector: 'app-daily-schedule-heuristics',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './daily-other-algorithms.component.html',
  styleUrls: ['./daily-other-algorithms.component.scss'],
})
export class DailyOtherAlgorithmsComponent {
  private service = inject(PlanningService);
  public form: FormGroup;
  public loading: boolean = false;
  public error: string | null = null;
  public success: string | null = null;
  public dailyPlan: DailyPlanDto | null = null;
  public lastExecutedAlgo: string | null = null;
  public readonly ALGO_CONFIG = {
    heuristics: { label: 'Heuristics', desc: 'Simple rule-based scheduling.' },
    multiple: { label: 'Multiple Resources', desc: 'Advanced resource allocation logic.' },
    genetic: { label: 'Genetic Algorithm', desc: 'Optimization via evolutionary strategies.' }
  };

  constructor(private fb: FormBuilder) {
    this.form = this.fb.group({
      date: ['', Validators.required],
      algorithm: ['heuristics', Validators.required]
    });
  }

  submit() {
    if (this.form.invalid) {
      this.error = 'Please provide a valid date and select an algorithm.';
      return;
    }

    const { date, algorithm } = this.form.value;
    this.loading = true;
    this.error = null;
    this.success = null;

    let request$: Observable<DailyPlanDto>;

    switch (algorithm) {
      case 'multiple':
        request$ = this.service.computeDailyMultipleResources(date);
        break;
      case 'genetic':
        request$ = this.service.computeDailyGenetic(date);
        break;
      default:
        request$ = this.service.computeDailyScheduleHeuristics(date);
    }

    request$.subscribe({
      next: (data) => {
        this.loading = false;
        this.dailyPlan = data;
        this.lastExecutedAlgo = this.ALGO_CONFIG[algorithm as keyof typeof this.ALGO_CONFIG].label;
        this.success = `Schedule computed successfully using ${algorithm} algorithm.`;
      },
      error: (err) => {
        this.loading = false;
        this.error = `Error calculating schedule with ${algorithm}.`;
      },
    });
  }

  get selectedAlgoInfo() {
    const type = this.form.get('algorithm')?.value as keyof typeof this.ALGO_CONFIG;
    return this.ALGO_CONFIG[type] || this.ALGO_CONFIG.heuristics;
  }
}
