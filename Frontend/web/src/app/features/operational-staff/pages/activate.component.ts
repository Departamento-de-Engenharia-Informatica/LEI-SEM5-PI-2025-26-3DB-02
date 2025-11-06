import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { OperationalStaffService } from '../services/operational-staff.service';

@Component({
  selector: 'app-operational-staff-activate',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './activate.component.html',
  styleUrls: ['./activate.component.scss']
})
export class OperationalStaffActivateComponent {
  private fb = inject(FormBuilder);
  private svc = inject(OperationalStaffService);
  private router = inject(Router);

  form = this.fb.group({
    id: ['', [Validators.required]]
  });

  activate() {
    if (this.form.invalid) return;
    this.svc.activate(this.form.value.id!).subscribe({
      next: () => alert('Activated'),
      error: (err) => alert(err?.error?.message ?? 'Error activating')
    });
  }

  deactivate() {
    if (this.form.invalid) return;
    this.svc.deactivate(this.form.value.id!).subscribe({
      next: () => alert('Deactivated'),
      error: (err) => alert(err?.error?.message ?? 'Error deactivating')
    });
  }

  back() { this.router.navigate(['/operational-staff']); }
}
