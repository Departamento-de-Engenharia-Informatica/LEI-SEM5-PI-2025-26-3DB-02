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
  public processingTimeMs: number | null = null;
  public readonly ALGO_CONFIG = {
    heuristics: { label: 'Heuristics', desc: 'Simple rule-based scheduling.' },
    multiple: { label: 'Multiple Resources', desc: 'Advanced resource allocation logic.' },
    genetic: { label: 'Genetic Algorithm', desc: 'Optimization via evolutionary strategies.' }
  };

  constructor(private fb: FormBuilder) {
    this.form = this.fb.group({
      date: ['', Validators.required],
      algorithm: ['heuristics', Validators.required],
      useMultipleResources: [false],
      populationSize: [null, [Validators.min(10)]],
      generations: [null, [Validators.min(10)]],
      mutationRate: [null, [Validators.min(0), Validators.max(1)]],
      maxTimeSeconds: [null, [Validators.min(1)]]
    });

    this.form.get('algorithm')?.valueChanges.subscribe(() => {
      this.dailyPlan = null;
      this.success = null;
      this.error = null;
      this.form.get('useMultipleResources')?.setValue(false, { emitEvent: false });
    });
  }

  submit() {
    if (this.form.invalid) {
      this.error = 'Please provide valid data.';
      return;
    }

    const { date, algorithm, useMultipleResources } = this.form.value;
    this.loading = true;
    this.error = null;
    this.success = null;
    this.dailyPlan = null;

    const startTime = performance.now();
    let request$: Observable<DailyPlanDto>;

    if (algorithm === 'multiple') {
      request$ = this.service.computeDailyMultipleResources(date);
    } else if (algorithm === 'genetic') {
      if (useMultipleResources) {
        request$ = this.service.computeDailyGeneticMultipleResources(date);
      } else {
        request$ = this.service.computeDailyGenetic(date);
      }
    } else {
      request$ = this.service.computeDailyScheduleHeuristics(date);
    }

    request$.subscribe({
      next: (data) => {
        const endTime = performance.now();
        this.processingTimeMs = Math.round(endTime - startTime);
        this.loading = false;
        this.dailyPlan = data;
        this.lastExecutedAlgo = this.ALGO_CONFIG[algorithm as keyof typeof this.ALGO_CONFIG].label +
          (algorithm === 'genetic' && useMultipleResources ? ' (Multiple Resources)' : '');
        this.success = `Schedule computed successfully using ${algorithm} algorithm.`;
      },
      error: (err) => {
        this.loading = false;
        this.error = `Error calculating schedule with ${algorithm}.`;
      },
    });
  }

  resetOptional() {
    this.form.patchValue({
      populationSize: null,
      generations: null,
      mutationRate: null,
      maxTimeSeconds: null
    });
  }

  get selectedAlgoInfo() {
    const type = this.form.get('algorithm')?.value as keyof typeof this.ALGO_CONFIG;
    return this.ALGO_CONFIG[type] || this.ALGO_CONFIG.heuristics;
  }
}
