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

  successMessage: string | null = null;
  errorMessage: string | null = null;

  async submit() {
    this.successMessage = null;
    this.errorMessage = null;

    if (this.form.invalid) return;

    const id = this.form.value.id!;
    const body: any = {};
    if (this.form.value.email?.trim()) body.email = this.form.value.email.trim();
    if (this.form.value.phoneNumber?.trim()) body.phoneNumber = this.form.value.phoneNumber.trim();

    if (!('email' in body) && !('phoneNumber' in body)) {
      const msg = 'Provide at least Email or Phone.';
      this.errorMessage = msg;
      alert(msg);
      return;
    }

    try {
      await firstValueFrom(this.svc.updateContact(id, body));
      const msg = 'Contact updated';
      this.successMessage = msg;
      alert(msg);
      this.router.navigate(['/app/operational-staff']);
    } catch (err: any) {
      const msg = err?.error?.message ?? err?.statusText ?? 'Error updating contact';
      this.errorMessage = msg;
      alert(msg);
    }
  }

  cancel() {
    this.router.navigate(['/app/operational-staff']);
  }
}
