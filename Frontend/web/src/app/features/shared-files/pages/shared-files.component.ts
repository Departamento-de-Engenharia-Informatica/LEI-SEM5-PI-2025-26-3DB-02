import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SharedFilesService } from '../services/shared-files.service';
import { RouterModule } from '@angular/router';

@Component({
  standalone: true,
  selector: 'app-shared-files',
  imports: [CommonModule, RouterModule],
  templateUrl: './shared-files.component.html',
  styleUrls: ['./shared-files.component.scss']
})
export class SharedFilesComponent implements OnInit {

  private svc = inject(SharedFilesService);

  files: string[] = [];
  loading = false;
  error: string | null = null;
  success: string | null = null;

  isAdmin = false; // supply from your auth token/claim

  ngOnInit(): void {
    this.loadFiles();
  }

  loadFiles() {
    this.loading = true;
    this.svc.list().subscribe({
      next: files => {
        this.files = files;
        this.loading = false;
      },
      error: () => {
        this.error = 'Failed to load shared files.';
        this.loading = false;
      }
    });
  }

  download(file: string) {
    this.svc.download(file).subscribe(blob => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = file;
      a.click();
      window.URL.revokeObjectURL(url);
    });
  }

  delete(file: string) {
    if (!confirm(`Delete "${file}"?`)) return;

    this.svc.delete(file).subscribe({
      next: () => {
        this.success = 'File deleted successfully.';
        this.files = this.files.filter(f => f !== file);
        setTimeout(() => this.success = null, 1500);
      },
      error: () => {
        this.error = 'Failed to delete file.';
        setTimeout(() => this.error = null, 2000);
      }
    });
  }
}
