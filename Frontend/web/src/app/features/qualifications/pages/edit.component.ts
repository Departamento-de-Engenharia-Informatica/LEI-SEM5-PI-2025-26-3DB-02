import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { QualificationService } from '../services/qualification.service';
import type { QualificationDto } from '../models/qualification.dto';

@Component({
  selector: 'app-qualification-edit',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './edit.component.html',
  styleUrls: ['./edit.component.scss']
})
export class QualificationEditComponent {
  private fb = inject(FormBuilder);
  private svc = inject(QualificationService);
  private router = inject(Router);

  form = this.fb.group({
    currentId: ['', [Validators.required, Validators.minLength(1)]],
    description: ['']
  });

  submitting = false;
  successMessage: string | null = null;
  errorMessage: string | null = null;

  async submit() {
    if (this.form.invalid) return;
    this.submitting = true;

    this.successMessage = null;
    this.errorMessage = null;

    const currentId = this.form.value.currentId!.trim();
    const newDesc = (this.form.value.description ?? '').trim();

    try {
      const current = await firstValueFrom(this.svc.getById(currentId));

      const dto: QualificationDto = {
        id: current.id,
        description: newDesc.length ? newDesc : (current.description ?? '')
      };

      await firstValueFrom(this.svc.update(currentId, dto));

      this.successMessage = 'Qualification updated successfully';
      alert(this.successMessage);

      this.router.navigate(['/app/qualifications']);
    } catch (err: any) {
      const msg =
        typeof err?.error === 'string'
          ? err.error
          : err?.error?.message ?? err?.statusText ?? 'Error updating';
      this.errorMessage = msg;
      alert(msg);
    } finally {
      this.submitting = false;
    }
  }

  cancel() {
    this.router.navigate(['/app/qualifications']);
  }
}
