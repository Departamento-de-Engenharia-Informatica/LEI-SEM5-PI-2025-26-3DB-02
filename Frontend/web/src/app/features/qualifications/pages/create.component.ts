import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { QualificationService } from '../services/qualification.service';
import type { CreatingQualificationDto } from '../models/qualification.dto';

@Component({
  selector: 'app-qualification-create',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './create.component.html',
  styleUrls: ['./create.component.scss']
})
export class QualificationCreateComponent {
  private fb = inject(FormBuilder);
  private svc = inject(QualificationService);
  private router = inject(Router);

  form = this.fb.group({
    description: ['', [Validators.required, Validators.minLength(3)]],
  });

  successMessage: string | null = null;
  errorMessage: string | null = null;

  submit() {
    if (this.form.invalid) return;

    const dto = this.form.value as CreatingQualificationDto;
    this.svc.create(dto).subscribe({
      next: () => {
        alert('Qualification created successfully.');
        this.successMessage = 'Qualification created successfully.';
        this.errorMessage = null;
        setTimeout(() => this.router.navigate(['/app/qualifications']), 1500);
      },
      error: err => {
        const msg =
          err?.error?.detail ||
          err?.error?.message ||
          err?.message ||
          'Error creating qualification';
        alert(msg);

        this.errorMessage = msg;
        this.successMessage = null;
      }
    });
  }

  cancel() {
    this.router.navigate(['/app/qualifications']);
  }
}
