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
    description: [''] // opcional (se vazio, mantém a atual)
  });

  submitting = false;

  async submit() {
    if (this.form.invalid) return;
    this.submitting = true;

    const currentId = this.form.value.currentId!.trim();
    const newDesc = (this.form.value.description ?? '').trim();

    try {
      // 1) buscar atual
      const current = await firstValueFrom(this.svc.getById(currentId));

      // 2) construir DTO mantendo o ID e a descrição caso campo esteja vazio
      const dto: QualificationDto = {
        id: current.id, // 👈 ID NÃO MUDA
        description: newDesc.length ? newDesc : (current.description ?? '')
      };

      // 3) atualizar com o mesmo ID na URL e no body
      await firstValueFrom(this.svc.update(currentId, dto));

      alert('Qualification updated');
      this.router.navigate(['/qualifications']);
    } catch (err: any) {
      const msg =
        typeof err?.error === 'string'
          ? err.error
          : err?.error?.message ?? err?.statusText ?? 'Error updating';
      alert(msg);
    } finally {
      this.submitting = false;
    }
  }

  cancel() {
    this.router.navigate(['/qualifications']);
  }
}
