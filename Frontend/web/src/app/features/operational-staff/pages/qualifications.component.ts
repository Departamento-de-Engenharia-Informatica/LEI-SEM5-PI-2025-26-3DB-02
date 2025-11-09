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

  /** Accessors usados no código e no template */
  idCtrl() { return this.form.get('id')!; }
  qCtrl() { return this.form.get('qualificationId')!; }

  /** Confirma se o staff já tem a qualificação */
  private hasQual(s: any, qid: string): boolean {
    return Array.isArray(s?.qualifications) &&
      s.qualifications.some((q: any) => (q?.id ?? q)?.toString() === qid);
  }

  async add() {
    const id  = (this.idCtrl().value ?? '').toString().trim();
    const qid = (this.qCtrl().value ?? '').toString().trim();
    if (!id || !qid) { alert('Please fill Staff ID and Qualification ID.'); return; }

    try {
      const staff = await firstValueFrom(this.svc.getById(id));
      if (this.hasQual(staff, qid)) {
        alert('Qualification already assigned to this staff.');
        return;
      }

      await firstValueFrom(this.svc.addQualification(id, qid));
      alert('Qualification added');
      this.qCtrl().reset('');
      setTimeout(() =>
        document.querySelector<HTMLInputElement>('input[formControlName="qualificationId"]')?.focus(), 0);
    } catch (err: any) {
      const status = err?.status;
      if (status === 404)       alert(err?.error?.message ?? 'Staff or Qualification not found.');
      else if (status === 401 || status === 403) alert('Not authorized.');
      else                      alert(err?.error?.message ?? 'Error adding qualification');
    }
  }

  async remove() {
    const id  = (this.idCtrl().value ?? '').toString().trim();
    const qid = (this.qCtrl().value ?? '').toString().trim();
    if (!id || !qid) { alert('Please fill Staff ID and Qualification ID.'); return; }

    try {
      // pré-validação: só tenta remover se existir associação
      const staff = await firstValueFrom(this.svc.getById(id));
      if (!this.hasQual(staff, qid)) {
        alert('Cannot remove: qualification is not associated with this staff.');
        return;
      }

      await firstValueFrom(this.svc.removeQualification(id, qid));
      alert('Qualification removed');
      this.qCtrl().reset('');
      setTimeout(() =>
        document.querySelector<HTMLInputElement>('input[formControlName="qualificationId"]')?.focus(), 0);
    } catch (err: any) {
      const status = err?.status;
      if (status === 404 || status === 400) {
        alert(err?.error?.message ?? 'Cannot remove: qualification is not associated with this staff.');
      } else if (status === 401 || status === 403) {
        alert('Not authorized.');
      } else {
        alert(err?.error?.message ?? 'Error removing qualification');
      }
    }
  }

  back() {
    this.router.navigate(['/app/operational-staff']);
  }
}
