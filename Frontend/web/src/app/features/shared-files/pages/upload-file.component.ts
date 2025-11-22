import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { SharedFilesService } from '../services/shared-files.service';

@Component({
  standalone: true,
  selector: 'app-shared-file-upload',
  imports: [CommonModule],
  templateUrl: './upload-file.component.html',
  styleUrls: ['./upload-file.component.scss']
})
export class UploadFileComponent {

  private svc = inject(SharedFilesService);
  private router = inject(Router);

  file: File | null = null;
  error: string | null = null;
  success: string | null = null;
  loading = false;

  selectFile(event: any) {
    this.file = event.target.files[0];
  }

  upload() {
    if (!this.file) {
      this.error = 'Select a file first.';
      return;
    }

    this.error = null;
    this.loading = true;

    this.svc.upload(this.file).subscribe({
      next: () => {
        this.loading = false;
        this.success = 'File uploaded successfully!';
        setTimeout(() => this.router.navigate(['/app/shared-files']), 1200);
      },
      error: () => {
        this.loading = false;
        this.error = 'Failed to upload file.';
      }
    });
  }

  cancel() {
    this.router.navigate(['/app/shared-files']);
  }
}
