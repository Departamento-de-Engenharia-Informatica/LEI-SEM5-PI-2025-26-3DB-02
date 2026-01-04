import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import { PlanningService } from '../services/planning.service';
import { DailyPlanDto, ScheduleDailyGeneticRequestDto } from '../models/planning.dto';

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

  loading = false;
  error: string | null = null;
  success: string | null = null;

  dailyPlan: DailyPlanDto | null = null;

  lastRunParams: Omit<ScheduleDailyGeneticRequestDto, 'date'> | null = null;

  form: FormGroup = this.fb.group({
    date: ['', Validators.required],

    populationSize: [null, [Validators.min(1)]],
    generations: [null, [Validators.min(1)]],
    mutationRate: [null, [Validators.min(0), Validators.max(1)]],
    maxTimeSeconds: [null, [Validators.min(1)]],

    mode: ['multi'],
  });

  resetOptional() {
    const date = this.form.get('date')?.value ?? '';
    this.form.reset({
      date,
      populationSize: null,
      generations: null,
      mutationRate: null,
      maxTimeSeconds: null,
      mode: 'multi',
    });
    this.error = null;
    this.success = null;
  }

  submit() {
    if (this.form.invalid) {
      this.error = 'Please provide a valid date.';
      return;
    }

    const v = this.form.value as any;

    const req: ScheduleDailyGeneticRequestDto = {
      date: this.toIsoDateOnly(v.date),

      populationSize: v.populationSize != null ? Number(v.populationSize) : undefined,
      generations: v.generations != null ? Number(v.generations) : undefined,
      mutationRate: v.mutationRate != null ? Number(v.mutationRate) : undefined,
      maxTimeSeconds: v.maxTimeSeconds != null ? Number(v.maxTimeSeconds) : undefined,

      mode: v.mode === 'single' || v.mode === 'multi' ? v.mode : undefined,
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
      mode: req.mode,
    };

    const svcAny = this.service as any;
    let request$: Observable<DailyPlanDto>;

    if (typeof svcAny.computeDailyGeneticWithParams === 'function') {
      request$ = svcAny.computeDailyGeneticWithParams(req);
    } else {
      request$ = this.service.computeDailyGenetic(req.date);
    }

    request$.subscribe({
      next: (data) => {
        this.loading = false;
        this.dailyPlan = {
          ...data,
          assignments: data.assignments ?? [],
          warnings: data.warnings ?? [],
        };
        this.success = 'Genetic schedule computed successfully.';
      },
      error: (err) => {
        this.loading = false;

        const errors = err?.error?.errors;
        if (errors) {
          this.error = Object.entries(errors)
            .map(([k, v]) => `${k}: ${(v as any[]).join(', ')}`)
            .join(', ');
          return;
        }

        this.error =
          err?.error?.title ||
          err?.error?.detail ||
          'Error calculating schedule with Genetic Algorithm.';
      },
    });
  }

  private toIsoDateOnly(value: any): string {
    if (!value) return '';
    if (typeof value === 'string') return value;
    const d = new Date(value);
    return !isNaN(d.getTime()) ? d.toISOString().slice(0, 10) : String(value);
  }
}
