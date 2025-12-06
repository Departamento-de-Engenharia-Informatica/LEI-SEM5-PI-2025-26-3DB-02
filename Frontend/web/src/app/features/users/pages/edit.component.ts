// src/app/features/users/pages/edit.component.ts
import {Component, inject, signal, computed, OnInit} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';

import { UserDto } from '../models/user.dto';
import { UserService } from '../services/user.service';

@Component({
  selector: 'app-user-edit',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './edit.component.html',
  styleUrls: ['./edit.component.scss'],
})
export class EditComponent implements OnInit {
  private fb = inject(FormBuilder);
  private users = inject(UserService);

  allUsers = signal<UserDto[]>([]);

  possibleRoles: string[] = [
    'PortAuthorityOfficer',
    'ShippingAgentRepresentative',
    'LogisticsOperator',
    'Administrator'
  ];

  findForm = this.fb.group({
    id: ['', [Validators.required]],
  });

  stateForm = this.fb.group({
    reason: [''],
  });

  replaceRolesForm = this.fb.group({
    roles: this.fb.control<string[]>([]),
  });

  addRoleForm = this.fb.group({
    role: ['', [Validators.required]],
  });

  loading = signal(false);
  error = signal<string | null>(null);
  success = signal<string | null>(null);
  user = signal<UserDto | null>(null);

  get uidCtrl() { return this.findForm.get('id'); }
  get reasonCtrl() { return this.stateForm.get('reason'); }
  canAct = computed(() => !!this.uidCtrl?.value && !this.loading());
  hasUser = computed(() => !!this.user());

  clearAlerts() { this.error.set(null); this.success.set(null); }

  ngOnInit() {
    this.users.listAll().subscribe({
      next: (list) => this.allUsers.set(list || [])
    });
  }

  // --- Fetch ---
  fetchById() {
    if (!this.uidCtrl?.value) return;
    this.clearAlerts();
    this.loading.set(true);

    this.users.getById(this.uidCtrl.value!).subscribe({
      next: u => {
        this.user.set(u);
        this.replaceRolesForm.patchValue({ roles: [...(u.roles ?? [])] });
        this.loading.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.error.set(this.readError(e));
        this.user.set(null);
        this.loading.set(false);
      }
    });
  }

  // --- Activate / Deactivate ---
  activate() {
    if (!this.uidCtrl?.value) return;
    this.clearAlerts();
    this.loading.set(true);

    this.users.activate(this.uidCtrl.value!).subscribe({
      next: u => {
        this.user.set(u);
        this.success.set('User activated successfully!');
        this.loading.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.error.set(this.readError(e));
        this.loading.set(false);
      }
    });
  }

  deactivate() {
    if (!this.uidCtrl?.value) return;
    this.clearAlerts();
    this.loading.set(true);

    const reason = (this.reasonCtrl?.value ?? '').trim() || undefined;
    this.users.deactivate(this.uidCtrl.value!, reason).subscribe({
      next: u => {
        this.user.set(u);
        this.success.set('User deactivated successfully!');
        this.loading.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.error.set(this.readError(e));
        this.loading.set(false);
      }
    });
  }

  // --- Replace all roles ---
  toggleReplaceRole(role: string, checked: boolean) {
    const current = [...(this.replaceRolesForm.value.roles ?? [])];
    const idx = current.indexOf(role);
    if (checked && idx === -1) current.push(role);
    if (!checked && idx !== -1) current.splice(idx, 1);
    this.replaceRolesForm.patchValue({ roles: current });
  }
  hasReplaceRole(role: string) {
    return (this.replaceRolesForm.value.roles ?? []).includes(role);
  }

  replaceRoles() {
    if (!this.uidCtrl?.value) return;
    this.clearAlerts();
    this.loading.set(true);

    const roles = this.replaceRolesForm.value.roles ?? [];
    this.users.replaceRoles(this.uidCtrl.value!, roles).subscribe({
      next: u => {
        this.user.set(u);
        this.success.set('Roles replaced successfully!');
        this.loading.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.error.set(this.readError(e));
        this.loading.set(false);
      }
    });
  }

  // --- Add / Remove single role ---
  addRole() {
    if (!this.uidCtrl?.value || this.addRoleForm.invalid) return;
    this.clearAlerts();
    this.loading.set(true);

    const role = this.addRoleForm.value.role!;
    this.users.addRole(this.uidCtrl.value!, role).subscribe({
      next: u => {
        this.user.set(u);
        this.replaceRolesForm.patchValue({ roles: [...(u.roles ?? [])] });
        this.addRoleForm.reset({ role: '' });
        this.success.set('Role added successfully!');
        this.loading.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.error.set(this.readError(e));
        this.loading.set(false);
      }
    });
  }

  removeRole(role: string) {
    if (!this.uidCtrl?.value) return;
    this.clearAlerts();
    this.loading.set(true);

    this.users.removeRole(this.uidCtrl.value!, role).subscribe({
      next: u => {
        this.user.set(u);
        this.replaceRolesForm.patchValue({ roles: [...(u.roles ?? [])] });
        this.success.set('Role removed successfully!');
        this.loading.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.error.set(this.readError(e));
        this.loading.set(false);
      }
    });
  }

  private readError(e: HttpErrorResponse): string {
    return e.error?.detail || e.error?.message || e.message || 'Request failed';
  }
}
