import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StorageAreaService } from '../services/storage-area.service';
import { Router } from '@angular/router';
import { StorageAreaDto } from '../models/storage-area.dto';

@Component({
  selector: 'app-storage-area-delete',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './delete.component.html',
  styleUrls: ['./delete.component.scss'],
})
export class StorageAreaDeleteComponent {
  private svc = inject(StorageAreaService);

  storageAreasList: StorageAreaDto[] = [];
  isLoading = false;
  errorMessage: string | null = null;

  // Modal state
  showConfirm = false;
  storageAreaToDelete: any = null;

  // Success message
  successMessage: string | null = null;

  ngOnInit(): void {
    this.loadStorageAreas();
  }

  loadStorageAreas() {
    this.isLoading = true;
    this.errorMessage = null;

    this.svc.getAll().subscribe({
      next: data => {
        this.storageAreasList = data;
        this.isLoading = false;
      },
      error: () => {
        this.errorMessage = 'Failed to load storage areas.';
        this.isLoading = false;
      }
    });
  }

  // Open confirmation modal
  confirmDelete(storageArea: any) {
    this.storageAreaToDelete = storageArea;
    this.showConfirm = true;
    this.successMessage = null; // clear previous success message
  }

  // Cancel modal
  cancelDelete() {
    this.showConfirm = false;
    this.storageAreaToDelete = null;
  }

  // Perform deletion
  deleteConfirmed() {
    if (!this.storageAreaToDelete) return;

    const storageAreaId = this.storageAreaToDelete.id;

    this.svc.delete(storageAreaId).subscribe({
      next: () => {
        this.storageAreasList = this.storageAreasList.filter(area => area.id !== storageAreaId);

        this.successMessage = `Storage area #${storageAreaId} deleted successfully.`;
        this.showConfirm = false;
        this.storageAreaToDelete = null;
      },
      error: () => {
        this.errorMessage = 'Failed to delete storage area.';
        this.showConfirm = false;
        this.storageAreaToDelete = null;
      }
    });
  }

  getLoadingState() { return this.isLoading; }
  getErrorMessage() { return this.errorMessage; }
  getStorageAreas() { return this.storageAreasList; }
}
