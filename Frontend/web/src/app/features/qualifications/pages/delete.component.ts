import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { QualificationService } from '../services/qualification.service';

@Component({
  selector: 'app-qualification-delete',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './delete.component.html',
  styleUrls: ['./delete.component.scss']
})
export class QualificationDeleteComponent {
  private fb = inject(FormBuilder);
  private svc = inject(QualificationService);
  private router = inject(Router);

  form = this.fb.group({
    id: ['', [Validators.required, Validators.minLength(1)]],
  });

  submit() {
    if (this.form.invalid) return;

    const id = this.form.value.id!;
    // 🔒 confirmation
    const ok = window.confirm(`Are you sure you want to delete qualification "${id}"?`);
    if (!ok) return;

    this.svc.delete(id).subscribe({
      next: () => {
        alert('Qualification deleted');
        this.router.navigate(['/app/qualifications']);
      },
      error: err => {
        const msg =
          err?.error?.detail ||
          err?.error?.message ||
          err?.message ||
          'Error deleting qualification';
        alert(msg);
      },
    });
  }

  cancel() { this.router.navigate(['/qualifications']); }
}
