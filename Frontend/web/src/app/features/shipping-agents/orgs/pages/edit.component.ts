import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {FormBuilder, ReactiveFormsModule, Validators} from '@angular/forms';
import { Router } from '@angular/router';
import { ShippingAgentOrgService } from '../services/shipping-agent-org.service';
import { ShippingAgentOrgDto, wrapName, wrapTaxNumber } from '../models/shipping-agent-org.dto';
import { switchMap, take, of } from 'rxjs';

@Component({
  standalone: true,
  selector: 'app-org-edit',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './edit.component.html',
  styleUrls: ['./edit.component.scss']
})
export class OrgEditComponent {

  private fb = inject(FormBuilder);
  private svc = inject(ShippingAgentOrgService);
  private router = inject(Router);

  form = this.fb.group({
    taxNumber: ['', [Validators.required, Validators.pattern(/^\d{9}$/)]],

    name: [''],  // optional

    street: [''],
    city: [''],
    postalCode: [''],
    country: ['']
  });

  loading = false;
  error: string | null = null;
  success: string | null = null;

  updateOrg() {
    if (this.form.invalid) {
      this.error = 'Please provide a valid tax number.';
      return;
    }

    const v = this.form.value;
    const tax = v.taxNumber!.trim();

    this.loading = true;
    this.success = null;
    this.error = null;

    this.svc.getByTaxNumber(tax).pipe(
      take(1),
      switchMap(existing => {
        if (!existing) return of(null);

        const dto: ShippingAgentOrgDto = {
          taxNumber: existing.taxNumber,
          name: v.name?.trim() ? wrapName(v.name.trim()) : existing.name,

          address: {
            street: v.street?.trim() || existing.address.street,
            city: v.city?.trim() || existing.address.city,
            postalCode: v.postalCode?.trim() || existing.address.postalCode,
            country: v.country?.trim() || existing.address.country
          }
        };

        return this.svc.update(dto);
      })
    ).subscribe({
      next: () => {
        this.loading = false;
        this.success = 'Organization updated successfully!';

        setTimeout(() => {
          this.success = null;
          this.router.navigate(['/app/shipping-agent/orgs']);
        }, 1200);
      },
      error: err => {
        this.loading = false;
        this.error = err?.error?.message || 'Failed to update organization.';
        setTimeout(() => this.error = null, 3000);
      }
    });
  }

  cancelEdit() {
    this.router.navigate(['/app/shipping-agent/orgs']);
  }
}
