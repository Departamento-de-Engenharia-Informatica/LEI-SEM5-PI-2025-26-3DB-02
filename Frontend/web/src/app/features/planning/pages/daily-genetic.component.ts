// daily-genetic.component.ts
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

  public loading = false;
  public error: string | null = null;
  public success: string | null = null;

  public dailyPlan: DailyPlanDto | null = null;

  public lastRunParams: Omit<ScheduleDailyGeneticRequestDto, 'date'> | null = null;

  public form: FormGroup = this.fb.group({
    date: ['', Validators.required],

    // optional fields, backend defaults apply when omitted
    populationSize: [null, [Validators.min(10), Validators.max(500)]],
    generations: [null, [Validators.min(10), Validators.max(5000)]],
    mutationRate: [null, [Validators.min(0), Validators.max(1)]],
    maxTimeSeconds: [null, [Validators.min(1), Validators.max(3600)]],

    // optional, if your backend supports it
    mode: ['multi'], // or 'single'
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

  useDefaults() {
    const date = this.form.get('date')?.value ?? '';
    this.form.patchValue({
      date,
      populationSize: 40,
      generations: 150,
      mutationRate: 0.05,
      maxTimeSeconds: 10,
      mode: this.form.get('mode')?.value ?? 'multi',
    });
    this.error = null;
    this.success = null;
  }

  submit() {
    if (this.form.invalid) {
      this.error = 'Please provide a valid date and valid GA parameters.';
      return;
    }

    const v = this.form.value as any;

    const req: ScheduleDailyGeneticRequestDto = {
      date: String(v.date),

      // only include if not null/empty, so backend defaults kick in
      populationSize: v.populationSize != null && v.populationSize !== '' ? Number(v.populationSize) : undefined,
      generations: v.generations != null && v.generations !== '' ? Number(v.generations) : undefined,
      mutationRate: v.mutationRate != null && v.mutationRate !== '' ? Number(v.mutationRate) : undefined,
      maxTimeSeconds: v.maxTimeSeconds != null && v.maxTimeSeconds !== '' ? Number(v.maxTimeSeconds) : undefined,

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

    let request$: Observable<DailyPlanDto>;

    // Prefer the params endpoint if available, otherwise fallback to date-only
    const svcAny = this.service as any;
    if (typeof svcAny.computeDailyGeneticWithParams === 'function') {
      request$ = svcAny.computeDailyGeneticWithParams(req);
    } else {
      request$ = this.service.computeDailyGenetic(req.date);
    }

    request$.subscribe({
      next: (data) => {
        this.loading = false;

        // normalize optional arrays for easier template rendering
        this.dailyPlan = {
          ...data,
          assignments: data.assignments ?? [],
          warnings: data.warnings ?? [],
        };

        this.success = 'Genetic schedule computed successfully.';
      },
      error: () => {
        this.loading = false;
        this.error = 'Error calculating schedule with Genetic Algorithm.';
      },
    });
  }
}
