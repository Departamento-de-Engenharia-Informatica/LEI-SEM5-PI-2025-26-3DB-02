import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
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

  submit() {
    if (this.form.invalid) return;
    const dto = this.form.value as CreatingQualificationDto;
    this.svc.create(dto).subscribe({
      next: () => {
        alert('Qualification created successfully.');
        this.router.navigate(['/app/qualifications']);
      },
      error: err => {
        const msg =
          err?.error?.detail ||
          err?.error?.message ||
          err?.message ||
          'Error creating qualification';
        alert(msg);
      }
    });
  }

  cancel() {
    this.router.navigate(['/app/qualifications']);
  }
}
