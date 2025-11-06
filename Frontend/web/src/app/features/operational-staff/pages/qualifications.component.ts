import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { OperationalStaffService } from '../services/operational-staff.service';

@Component({
  selector: 'app-operational-staff-qualifications',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './qualifications.component.html',
  styleUrls: ['./qualifications.component.scss']
})
export class OperationalStaffQualificationsComponent {
  private fb = inject(FormBuilder);
  private svc = inject(OperationalStaffService);
  private router = inject(Router);

  form = this.fb.group({
    id: ['', [Validators.required]],
    qualificationId: ['', [Validators.required]]
  });

  add() {
    if (this.form.invalid) return;
    const { id, qualificationId } = this.form.value as any;
    this.svc.addQualification(id, qualificationId).subscribe({
      next: () => alert('Qualification added'),
      error: (err) => alert(err?.error?.message ?? 'Error adding qualification')
    });
  }

  remove() {
    if (this.form.invalid) return;
    const { id, qualificationId } = this.form.value as any;
    const ok = window.confirm(`Remove qualification "${qualificationId}" from "${id}"?`);
    if (!ok) return;

    this.svc.removeQualification(id, qualificationId).subscribe({
      next: () => alert('Qualification removed'),
      error: (err) => alert(err?.error?.message ?? 'Error removing qualification')
    });
  }

  back() { this.router.navigate(['/operational-staff']); }
}
