import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {FormBuilder, FormsModule, ReactiveFormsModule, Validators} from '@angular/forms';
import { Router } from '@angular/router';
import { ShippingAgentOrgService} from '../services/shipping-agent-org.service';
import {CreatingShippingAgentOrgDto, wrapTaxNumber, wrapName} from '../models/shipping-agent-org.dto';

@Component({
  standalone: true,
  selector: 'app-org-create',
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './create.component.html',
  styleUrls: ['./create.component.scss']
})
export class OrgCreateComponent {
  private fb = inject(FormBuilder);
  private svc = inject(ShippingAgentOrgService);
  protected router = inject(Router);

  // Form group with validators
  form = this.fb.group({
    taxNumber: [
      '',
      [
        Validators.required,
        Validators.pattern(/^\d{9}$/) // Must be exactly 9 digits (matches backend)
      ]
    ],

    name: [
      '',
      [
        Validators.required,
        Validators.pattern(/^\s*\S+(?:\s+\S+)+\s*$/)
        // Requires at least two words → matches backend Name.cs
      ]
    ],

    street: ['', [Validators.required]],
    city: ['', [Validators.required]],

    postalCode: [
      '',
      [
        Validators.required
        // Country-specific validation is performed by backend
      ]
    ],

    country: ['', [Validators.required]]
  });


  // Loading and error states
  loading = false;
  error: string | null = null;

  // Submit form
  createOrg() {
    if (this.form.invalid) {
      this.error = 'Please fill in all fields correctly.';
      return;
    }
    const formValues = this.form.value;
    const taxNumber = formValues.taxNumber?.trim() ?? '';
    const name = formValues.name?.trim() ?? '';

    const street = formValues.street?.trim() ?? '';
    const city = formValues.city?.trim() ?? '';
    const postalCode = formValues.postalCode?.trim() ?? '';
    const country = formValues.country?.trim() ?? '';

    this.loading = true;
    this.error = null;

    this.svc.create({
      taxNumber: wrapTaxNumber(taxNumber),
      name: wrapName(name),
      address: {
        street,
        city,
        postalCode,
        country
      }
    }).subscribe({
      next: () => {
        this.loading = false;
        this.router.navigate(['/app/shipping-agent/orgs']);
      },
      error: err => {
        this.error = this.readError(err);
        this.loading = false;
      }
    });
  }

  private readError(err: any): string {
    return err?.error?.message || 'Request failed. Check API and proxy settings.';
  }

  cancelCreation() {
    this.router.navigate(['/app/shipping-agents/orgs']);
  }
}


