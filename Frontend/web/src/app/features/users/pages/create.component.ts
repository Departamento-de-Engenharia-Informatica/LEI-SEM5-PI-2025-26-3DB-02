import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { CreateUserDto, UserDto } from '../models/user.dto';
import { UserService } from '../services/user.service';

@Component({
  selector: 'app-user-create',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './create.component.html',
  styleUrls: ['./create.component.scss'],
})
export class CreateComponent {
  private fb = inject(FormBuilder);
  private users = inject(UserService);

  possibleRoles: string[] = [
    'PortAuthorityOfficer',
    'ShippingAgentRepresentative',
    'LogisticsOperator',
    'Administrator'
  ];

  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    username: [''],
    roles: this.fb.control<string[]>([]),
    deactivationReason: [''],
  });

  loading = false;
  error: string | null = null;
  success: string | null = null;
  created: UserDto | null = null;

  get email() { return this.form.get('email'); }

  emailError(): string {
    if (!this.email) return '';
    if (this.email.hasError('required')) return 'Email is required.';
    if (this.email.hasError('email')) return 'Invalid email format.';
    return '';
  }

  hasRole(role: string): boolean {
    return (this.form.value.roles ?? []).includes(role);
  }

  toggleRole(role: string, checked: boolean) {
    const current = [...(this.form.value.roles ?? [])];
    const idx = current.indexOf(role);
    if (checked && idx === -1) current.push(role);
    if (!checked && idx !== -1) current.splice(idx, 1);
    this.form.patchValue({ roles: current });
  }

  resetForm() {
    this.form.reset({ email: '', username: '', roles: [], deactivationReason: '' });
    this.error = null;
    this.success = null;
    this.created = null;
  }

  submit() {
    if (this.form.invalid) {
      this.error = 'Please fix the form errors.';
      this.success = null;
      return;
    }

    const f = this.form.value;
    const payload: CreateUserDto = {
      email: f.email?.trim() ?? null,
      username: f.username?.trim() || null,
      roles: (f.roles && f.roles.length) ? f.roles : null,
      deactivationReason: f.deactivationReason?.trim() || null,
    };

    this.loading = true;
    this.error = null;
    this.success = null;
    this.created = null;

    this.users.create(payload).subscribe({
      next: res => {
        this.created = res;
        this.success = 'User created successfully!';
        this.loading = false;
        this.resetForm();
      },
      error: (e: HttpErrorResponse) => {
        this.error = this.readError(e);
        this.loading = false;
      }
    });
  }

  private readError(e: HttpErrorResponse): string {
    return (e.error?.detail || e.error?.message || e.message || 'Request failed');
  }
}
