import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PlanningService } from '../services/planning.service';
import { RebalanceResultDto } from '../models/planning.dto';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-rebalance-docks',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './rebalance-docks.component.html',
  styleUrls: ['./rebalance-docks.component.scss'],
})
export class RebalanceDocksComponent {
  private service = inject(PlanningService);
  public form: FormGroup;
  public loading: boolean = false;
  public error: string | null = null;
  public success: string | null = null;
  public result: RebalanceResultDto | null = null;

  constructor(private fb: FormBuilder) {
    this.form = this.fb.group({
      date: ['', Validators.required],
    });
  }

  submit() {
    if (this.form.invalid) return;

    this.loading = true;
    this.error = null;
    this.result = null;

    this.service.computeDockRebalance(this.form.value.date).subscribe({
      next: (data) => {
        this.loading = false;
        this.result = data;
        this.success = 'Dock rebalancing proposal generated successfully.';
      },
      error: (err) => {
        this.loading = false;
        this.error = 'Error generating rebalancing proposal.';
      }
    });
  }
}
