import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { OperationalStaffService } from '../services/operational-staff.service';

@Component({
  selector: 'app-operational-staff-edit-contact',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './edit-contact.component.html',
  styleUrls: ['./edit-contact.component.scss']
})
export class OperationalStaffEditContactComponent {
  private fb = inject(FormBuilder);
  private svc = inject(OperationalStaffService);
  private router = inject(Router);

  form = this.fb.group({
    id: ['', [Validators.required]],
    email: [''],
    phoneNumber: ['']
  });

  async submit() {
    if (this.form.invalid) return;
    const id = this.form.value.id!;
    const body: any = {};
    if (this.form.value.email?.trim()) body.email = this.form.value.email.trim();
    if (this.form.value.phoneNumber?.trim()) body.phoneNumber = this.form.value.phoneNumber.trim();

    if (!('email' in body) && !('phoneNumber' in body)) {
      alert('Provide at least Email or Phone.');
      return;
    }

    try {
      await firstValueFrom(this.svc.updateContact(id, body));
      alert('Contact updated');
      this.router.navigate(['/app/operational-staff']);
    } catch (err: any) {
      const msg = err?.error?.message ?? err?.statusText ?? 'Error updating contact';
      alert(msg);
    }
  }

  cancel() { this.router.navigate(['/app/operational-staff']); }
}
