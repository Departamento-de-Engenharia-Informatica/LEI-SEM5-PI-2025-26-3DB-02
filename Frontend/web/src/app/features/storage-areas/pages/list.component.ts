import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms'; // Import FormsModule here
import { StorageAreaService } from '../services/storage-area.service';
import { StorageAreaDto } from '../models/storage-area.dto'; // Import StorageArea model

@Component({
  selector: 'app-storage-area-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.scss'],
})
export class StorageAreaListComponent implements OnInit {
  private svc = inject(StorageAreaService);

  storageAreasList: StorageAreaDto[] = [];  // Define storageAreasList as an array of StorageAreaDto objects
  storageAreaId: string = '';
  storageAreaType: string = '';
  isLoading: boolean = false;
  errorMessage: string | null = null;

  // Results per search operation
  storageAreaById: StorageAreaDto | null = null;
  storageAreaByType: StorageAreaDto[] = [];

  loadingId = false;
  loadingType = false;

  errorId: string | null = null;
  errorType: string | null = null;

  ngOnInit(): void {
    this.loadAllStorageAreas();
  }

  // Fetch all storage areas
  loadAllStorageAreas() {
    this.isLoading = true;
    this.svc.getAll().subscribe({
      next: (data) => {
        this.storageAreasList = data;
        this.isLoading = false;
      },
      error: () => {
        this.errorMessage = 'Failed to load storage areas.';
        this.isLoading = false;
      }
    });
  }

  // Fetch by Storage Area ID
  fetchById() {
    this.loadingId = true;
    this.svc.getById(this.storageAreaId).subscribe({
      next: (data) => {
        this.storageAreaById = data;
        this.loadingId = false;
      },
      error: (err) => {
        this.errorId = err?.error?.message || 'Failed to fetch by ID';
        this.loadingId = false;
      }
    });
  }

  // Fetch by Storage Area Type
  fetchByType() {
    this.loadingType = true;
    this.svc.getAll().subscribe({
      next: (data) => {
        this.storageAreaByType = data.filter(area => area.type === this.storageAreaType);
        this.loadingType = false;
      },
      error: (err) => {
        this.errorType = err?.error?.message || 'Failed to fetch by Type';
        this.loadingType = false;
      }
    });
  }

  // Getter method to return storage areas list
  getStorageAreas() {
    return this.storageAreasList;
  }

  // Getter methods for loading and error states
  getLoadingState() {
    return this.isLoading;
  }

  getErrorMessage() {
    return this.errorMessage;
  }
}
