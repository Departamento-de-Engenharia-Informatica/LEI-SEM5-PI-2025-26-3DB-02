import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ShippingAgentOrgService } from '../services/shipping-agent-org.service';
import { ShippingAgentOrgDto } from '../models/shipping-agent-org.dto';

@Component({
  standalone: true,
  selector: 'app-org-list',
  imports: [CommonModule],
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.scss']
})
export class OrgListComponent {
  private svc = inject(ShippingAgentOrgService);

  // --- Card 1: List All ---
  items = signal<ShippingAgentOrgDto[]>([]);
  loadingAll = signal<boolean>(false);
  errorAll = signal<string | null>(null);

  // --- Card 2: Get by Tax Number ---
  taxNumberInput = signal<string>('');
  resultByTaxNumber = signal<ShippingAgentOrgDto | null>(null);
  loadingByTaxNumber = signal<boolean>(false);
  errorByTaxNumber = signal<string | null>(null);

  // --- Card 3: Get by Name ---
  nameInput = signal<string>('');
  resultByName = signal<ShippingAgentOrgDto | null>(null);
  loadingByName = signal<boolean>(false);
  errorByName = signal<string | null>(null);

  // ============================
  //           ACTIONS
  // ============================

  // ---- CARD 1: Load all organizations ----
  loadAll() {
    this.loadingAll.set(true);
    this.errorAll.set(null);

    this.svc.getAll().subscribe({
      next: data => {
        this.items.set(data);
        this.loadingAll.set(false);
      },
      error: err => {
        this.errorAll.set(this.readError(err));
        this.loadingAll.set(false);
      }
    });
  }

  // ---- CARD 2: Fetch by Tax Number ----
  fetchByTaxNumber() {
    const tax = this.taxNumberInput().trim();
    if (!tax) {
      this.errorByTaxNumber.set('Please provide a tax number.');
      return;
    }

    this.loadingByTaxNumber.set(true);
    this.errorByTaxNumber.set(null);
    this.resultByTaxNumber.set(null);

    this.svc.getByTaxNumber(tax).subscribe({
      next: org => {
        this.resultByTaxNumber.set(org);
        this.loadingByTaxNumber.set(false);
      },
      error: err => {
        this.errorByTaxNumber.set(this.readError(err));
        this.loadingByTaxNumber.set(false);
      }
    });
  }

  // ---- CARD 3: Fetch by Name ----
  fetchByName() {
    const name = this.nameInput().trim();
    if (!name) {
      this.errorByName.set('Please provide a name.');
      return;
    }

    this.loadingByName.set(true);
    this.errorByName.set(null);
    this.resultByName.set(null);

    this.svc.getByName(name).subscribe({
      next: org => {
        this.resultByName.set(org);
        this.loadingByName.set(false);
      },
      error: err => {
        this.errorByName.set(this.readError(err));
        this.loadingByName.set(false);
      }
    });
  }

  // ============================
  //           HELPERS
  // ============================

  onTaxNumberInput(v: string) {
    this.taxNumberInput.set(v ?? '');
  }

  onNameInput(v: string) {
    this.nameInput.set(v ?? '');
  }

  private readError(err: any): string {
    if (err?.status === 404) return 'No organization found.';
    if (err?.error?.message) return err.error.message;
    return 'Request failed. Check API and proxy settings.';
  }
}
