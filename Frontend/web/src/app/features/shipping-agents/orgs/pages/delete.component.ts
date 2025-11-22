import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {FormBuilder, ReactiveFormsModule, Validators} from '@angular/forms';
import { Router } from '@angular/router';
import { ShippingAgentOrgService } from '../services/shipping-agent-org.service';

@Component({
  standalone: true,
  selector: 'app-org-delete',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './delete.component.html',
  styleUrls: ['./delete.component.scss']
})
export class OrgDeleteComponent {

  private fb = inject(FormBuilder);
  private svc = inject(ShippingAgentOrgService);
  private router = inject(Router);

  form = this.fb.group({
    taxNumber: [
      '',
      [Validators.required, Validators.pattern(/^\d{9}$/)]
    ]
  });

  loading = false;
  error: string | null = null;
  success: string | null = null;

  deleteOrg() {
    if (this.form.invalid) {
      this.error = 'Please provide a valid tax number.';
      return;
    }

    const tax = this.form.value.taxNumber!.trim();

    this.loading = true;
    this.error = null;
    this.success = null;

    this.svc.delete(tax).subscribe({
      next: () => {
        this.loading = false;
        this.success = 'Organization deleted successfully!';

        setTimeout(() => {
          this.success = null;
          this.router.navigate(['/app/shipping-agent/orgs']);
        }, 1200);
      },
      error: err => {
        this.loading = false;
        this.error = err?.error?.message || 'Failed to delete organization.';
        setTimeout(() => this.error = null, 3000);
      }
    });
  }

  cancel() {
    this.router.navigate(['/app/shipping-agent/orgs']);
  }
}
