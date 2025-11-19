import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { VesselService } from '../services/vessel.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-vessel-delete',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './delete.component.html',
  styleUrls: ['./delete.component.scss'],
})
export class VesselDeleteComponent {
  private svc = inject(VesselService);

  vesselsList: any[] = [];
  isLoading = false;
  errorMessage: string | null = null;

  // Modal state
  showConfirm = false;
  vesselToDelete: any = null;

  // Success message
  successMessage: string | null = null;

  ngOnInit(): void {
    this.loadVessels();
  }

  loadVessels() {
    this.isLoading = true;
    this.errorMessage = null;

    this.svc.getAll().subscribe({
      next: data => {
        this.vesselsList = data;
        this.isLoading = false;
      },
      error: () => {
        this.errorMessage = 'Failed to load vessels.';
        this.isLoading = false;
      }
    });
  }

  // Open confirmation modal
  confirmDelete(vessel: any) {
    this.vesselToDelete = vessel;
    this.showConfirm = true;
    this.successMessage = null; // clear previous success message
  }

  // Cancel modal
  cancelDelete() {
    this.showConfirm = false;
    this.vesselToDelete = null;
  }

  // Perform deletion
  deleteConfirmed() {
    if (!this.vesselToDelete) return;

    const vesselId = this.vesselToDelete.id.number;

    this.svc.delete(vesselId).subscribe({
      next: () => {
        this.vesselsList = this.vesselsList.filter(v => v.id.number !== vesselId);

        this.successMessage = `Vessel #${vesselId} deleted successfully.`;
        this.showConfirm = false;
        this.vesselToDelete = null;
      },
      error: () => {
        this.errorMessage = 'Failed to delete vessel.';
        this.showConfirm = false;
        this.vesselToDelete = null;
      }
    });
  }

  getLoadingState() { return this.isLoading; }
  getErrorMessage() { return this.errorMessage; }
  getVessels() { return this.vesselsList; }
}
