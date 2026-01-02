import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import Swal from 'sweetalert2';
import { IncidentTypesService } from '../services/incident-types.service';
import { IncidentTypeDto } from '../models/incident-type.dto';

@Component({
  selector: 'app-incident-types-list',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './incident-types-list.component.html',
  styleUrls: ['./incident-types-list.component.scss']
})
export class IncidentTypesListComponent implements OnInit {
  private service = inject(IncidentTypesService);

  loading = false;
  list: IncidentTypeDto[] = [];

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading = true;

    this.service.list().subscribe({
      next: (data: IncidentTypeDto[] | { message: string }) => {
        if (Array.isArray(data)) {
          this.list = data;
        } else {
          this.list = [];
          console.warn('No incident types found:', data.message);
        }
        this.loading = false;
      },
      error: (err: any) => {
        this.loading = false;
        const msg = err?.error?.error || err?.error?.message || 'Failed to load incident types.';
        Swal.fire({
          title: 'Load failed',
          text: msg,
          icon: 'error',
          background: '#1e1b1b',
          color: '#fecaca',
          confirmButtonColor: '#ef4444'
        });
      }
    });
  }

  onDelete(t: IncidentTypeDto) {
    Swal.fire({
      title: 'Delete type?',
      text: `This will delete ${t.id}.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
      background: '#0f172a',
      color: '#eaf2ff',
      confirmButtonColor: '#ef4444'
    }).then(result => {
      if (!result.isConfirmed) return;

      this.service.delete(t.id).subscribe({
        next: () => {
          Swal.fire({
            title: 'Deleted',
            text: 'Incident Type deleted successfully.',
            icon: 'success',
            background: '#0f172a',
            color: '#eaf2ff',
            confirmButtonColor: '#1d4ed8'
          });
          this.load();
        },
        error: (err: any) => {
          const msg = err?.error?.error || err?.error?.message || 'Delete failed.';
          Swal.fire({
            title: 'Delete failed',
            text: msg,
            icon: 'error',
            background: '#1e1b1b',
            color: '#fecaca',
            confirmButtonColor: '#ef4444'
          });
        }
      });
    });
  }
}
