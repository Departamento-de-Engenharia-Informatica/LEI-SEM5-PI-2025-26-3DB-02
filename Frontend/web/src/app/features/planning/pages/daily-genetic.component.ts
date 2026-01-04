// daily-genetic.component.ts
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import { PlanningService } from '../services/planning.service';
import { DailyPlanDto } from '../models/planning.dto';

type GeneticRequest = {
  date: string;
  populationSize?: number;
  generations?: number;
  mutationRate?: number;
  maxTimeSeconds?: number;
};

@Component({
  selector: 'app-daily-genetic',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './daily-genetic.component.html',
  styleUrls: ['./daily-genetic.component.scss'],
})
export class DailyGeneticComponent {
  private service = inject(PlanningService);
  private fb = inject(FormBuilder);

  public loading = false;
  public error: string | null = null;
  public success: string | null = null;

  public dailyPlan: DailyPlanDto | null = null;

  public lastRunParams: Omit<GeneticRequest, 'date'> | null = null;

  private readonly DEFAULTS: Required<Omit<GeneticRequest, 'date'>> = {
    populationSize: 40,
    generations: 150,
    mutationRate: 0.05,
    maxTimeSeconds: 10,
  };

  public form: FormGroup = this.fb.group({
    date: ['', Validators.required],

    populationSize: [null, [Validators.min(10), Validators.max(500)]],
    generations: [null, [Validators.min(10), Validators.max(5000)]],
    mutationRate: [null, [Validators.min(0), Validators.max(1)]],
    maxTimeSeconds: [null, [Validators.min(1), Validators.max(3600)]],
  });

  resetDefaults() {
    const date = this.form.get('date')?.value ?? '';
    this.form.reset({ date, ...this.DEFAULTS });
    this.error = null;
    this.success = null;
  }

  submit() {
    if (this.form.invalid) {
      this.error = 'Please provide a valid date and valid GA parameters.';
      return;
    }

    const value = this.form.value;

    const req: GeneticRequest = {
      date: value.date,
      populationSize: value.populationSize ?? undefined,
      generations: value.generations ?? undefined,
      mutationRate: value.mutationRate ?? undefined,
      maxTimeSeconds: value.maxTimeSeconds ?? undefined,
    };

    this.loading = true;
    this.error = null;
    this.success = null;
    this.dailyPlan = null;

    this.lastRunParams = {
      populationSize: req.populationSize,
      generations: req.generations,
      mutationRate: req.mutationRate,
      maxTimeSeconds: req.maxTimeSeconds,
    };

    let request$: Observable<DailyPlanDto>;

    const maybeHasParams = (this.service as any).computeDailyGeneticWithParams;

    if (typeof maybeHasParams === 'function') {
      request$ = (this.service as any).computeDailyGeneticWithParams(req);
    } else {
      request$ = this.service.computeDailyGenetic(req.date);
    }

    request$.subscribe({
      next: (data) => {
        this.loading = false;
        this.dailyPlan = data;
        this.success = 'Genetic schedule computed successfully.';
      },
      error: () => {
        this.loading = false;
        this.error = 'Error calculating schedule with Genetic Algorithm.';
      },
    });
  }
}
