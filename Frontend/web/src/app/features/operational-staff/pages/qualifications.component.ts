import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { OperationalStaffService } from '../services/operational-staff.service';

@Component({
  selector: 'app-operational-staff-qualifications',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './qualifications.component.html',
  styleUrls: ['./qualifications.component.scss'],
})
export class OperationalStaffQualificationsComponent {
  private fb = inject(FormBuilder);
  private svc = inject(OperationalStaffService);
  private router = inject(Router);

  form = this.fb.group({
    id: ['', [Validators.required, Validators.minLength(5)]],
    qualificationId: ['', [Validators.required, Validators.minLength(3)]],
  });

  successMessage: string | null = null;
  errorMessage: string | null = null;

  idCtrl() { return this.form.get('id')!; }
  qCtrl() { return this.form.get('qualificationId')!; }

  private hasQual(s: any, qid: string): boolean {
    return Array.isArray(s?.qualifications) &&
      s.qualifications.some((q: any) => (q?.id ?? q)?.toString() === qid);
  }

  async add() {
    const id  = (this.idCtrl().value ?? '').toString().trim();
    const qid = (this.qCtrl().value ?? '').toString().trim();
    if (!id || !qid) {
      alert('Please fill Staff ID and Qualification ID.');
      this.errorMessage = 'Please fill Staff ID and Qualification ID.';
      this.successMessage = null;
      return;
    }

    try {
      const staff = await firstValueFrom(this.svc.getById(id));
      if (this.hasQual(staff, qid)) {
        alert('Qualification already assigned to this staff.');
        this.errorMessage = 'Qualification already assigned to this staff.';
        this.successMessage = null;
        return;
      }

      await firstValueFrom(this.svc.addQualification(id, qid));
      alert('Qualification added');
      this.successMessage = 'Qualification successfully added!';
      this.errorMessage = null;

      this.qCtrl().reset('');
      setTimeout(() =>
        document.querySelector<HTMLInputElement>('input[formControlName="qualificationId"]')?.focus(), 0);
    } catch (err: any) {
      const status = err?.status;
      let msg = 'Error adding qualification';
      if (status === 404) msg = err?.error?.message ?? 'Staff or Qualification not found.';
      else if (status === 401 || status === 403) msg = 'Not authorized.';
      else msg = err?.error?.message ?? msg;

      alert(msg);
      this.errorMessage = msg;
      this.successMessage = null;
    }
  }

  async remove() {
    const id  = (this.idCtrl().value ?? '').toString().trim();
    const qid = (this.qCtrl().value ?? '').toString().trim();
    if (!id || !qid) {
      alert('Please fill Staff ID and Qualification ID.');
      this.errorMessage = 'Please fill Staff ID and Qualification ID.';
      this.successMessage = null;
      return;
    }

    try {
      const staff = await firstValueFrom(this.svc.getById(id));
      if (!this.hasQual(staff, qid)) {
        alert('Cannot remove: qualification is not associated with this staff.');
        this.errorMessage = 'Cannot remove: qualification is not associated with this staff.';
        this.successMessage = null;
        return;
      }

      await firstValueFrom(this.svc.removeQualification(id, qid));
      alert('Qualification removed');
      this.successMessage = 'Qualification successfully removed!';
      this.errorMessage = null;

      this.qCtrl().reset('');
      setTimeout(() =>
        document.querySelector<HTMLInputElement>('input[formControlName="qualificationId"]')?.focus(), 0);
    } catch (err: any) {
      const status = err?.status;
      let msg = 'Error removing qualification';
      if (status === 404 || status === 400) msg = err?.error?.message ?? 'Cannot remove: qualification not associated.';
      else if (status === 401 || status === 403) msg = 'Not authorized.';
      else msg = err?.error?.message ?? msg;

      alert(msg);
      this.errorMessage = msg;
      this.successMessage = null;
    }
  }

  back() {
    this.router.navigate(['/app/operational-staff']);
  }
}
