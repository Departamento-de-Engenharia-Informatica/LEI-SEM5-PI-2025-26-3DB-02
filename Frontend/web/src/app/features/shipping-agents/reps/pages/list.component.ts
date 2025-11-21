import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ShippingAgentRepService } from '../services/shipping-agent-rep.service';
import { ShippingAgentRepDto } from '../models/shipping-agent-rep.dto';

@Component({
  standalone: true,
  selector: 'app-rep-list',
  imports: [CommonModule],
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.scss']
})
export class RepListComponent {

  private svc = inject(ShippingAgentRepService);

  // List All
  reps = signal<ShippingAgentRepDto[]>([]);
  loadingAll = signal(false);
  errorAll = signal<string | null>(null);

  // By Citizen ID
  citizenInput = signal('');
  repByCitizen = signal<ShippingAgentRepDto | null>(null);
  loadingCitizen = signal(false);
  errorCitizen = signal<string | null>(null);

  // By Organization
  orgInput = signal('');
  repsByOrg = signal<ShippingAgentRepDto[]>([]);
  loadingOrg = signal(false);
  errorOrg = signal<string | null>(null);

  // By Name
  nameInput = signal('');
  repsByName = signal<ShippingAgentRepDto[]>([]);
  loadingName = signal(false);
  errorName = signal<string | null>(null);

  // =========================
  //      ACTIONS
  // =========================

  loadAll() {
    this.loadingAll.set(true);
    this.errorAll.set(null);

    this.svc.getAll().subscribe({
      next: data => {
        this.reps.set(data);
        this.loadingAll.set(false);
      },
      error: err => {
        this.errorAll.set(this.readError(err));
        this.loadingAll.set(false);
      }
    });
  }

  fetchByCitizenId() {
    const id = this.citizenInput().trim();
    if (!id) { this.errorCitizen.set('Enter Citizen ID'); return; }

    this.loadingCitizen.set(true);
    this.errorCitizen.set(null);
    this.repByCitizen.set(null);

    this.svc.getByCitizenId(id).subscribe({
      next: data => {
        this.repByCitizen.set(data);
        this.loadingCitizen.set(false);
      },
      error: err => {
        this.errorCitizen.set(this.readError(err));
        this.loadingCitizen.set(false);
      }
    });
  }

  fetchByOrg() {
    const id = this.orgInput().trim();
    if (!id) { this.errorOrg.set('Enter organization tax number'); return; }

    this.loadingOrg.set(true);
    this.errorOrg.set(null);
    this.repsByOrg.set([]);

    this.svc.getByOrg(id).subscribe({
      next: data => {
        this.repsByOrg.set(data);
        this.loadingOrg.set(false);
      },
      error: err => {
        this.errorOrg.set(this.readError(err));
        this.loadingOrg.set(false);
      }
    });
  }

  fetchByName() {
    const name = this.nameInput().trim();
    if (!name) { this.errorName.set('Enter a name'); return; }

    this.loadingName.set(true);
    this.errorName.set(null);
    this.repsByName.set([]);

    this.svc.getByName(name).subscribe({
      next: data => {
        this.repsByName.set(data);
        this.loadingName.set(false);
      },
      error: err => {
        this.errorName.set(this.readError(err));
        this.loadingName.set(false);
      }
    });
  }

  // =========================
  //      Helper
  // =========================

  private readError(err: any): string {
    if (err?.status === 404) return 'No matches found.';
    if (err?.error?.message) return err.error.message;
    return 'Request failed.';
  }
}
