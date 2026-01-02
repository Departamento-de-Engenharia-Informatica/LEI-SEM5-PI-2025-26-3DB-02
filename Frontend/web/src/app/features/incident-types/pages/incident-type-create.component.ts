import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import { IncidentTypesService } from '../services/incident-types.service';
import { CreateIncidentTypeRequest } from '../models/incident-type.dto';

@Component({
  selector: 'app-incident-type-create',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './incident-type-create.component.html',
  styleUrls: ['./incident-type-create.component.scss']
})
export class IncidentTypeCreateComponent {
  private service = inject(IncidentTypesService);

  id = '';
  name = '';
  description = '';
  severity = 'MAJOR';

  loading = false;

  severities = ['MINOR', 'MAJOR', 'CRITICAL'];

  onCreate() {
    this.loading = true;

    const payload: CreateIncidentTypeRequest = {
      id: this.id.trim(),
      name: this.name.trim(),
      description: this.description.trim(),
      severity: this.severity
    };

    this.service.create(payload).subscribe({
      next: () => {
        this.loading = false;
        Swal.fire({
          title: 'Success!',
          text: 'Incident Type created successfully.',
          icon: 'success',
          background: '#0f172a',
          color: '#eaf2ff',
          confirmButtonColor: '#1d4ed8'
        });
        this.reset();
      },
      error: (err) => {
        this.loading = false;
        const msg = err?.error?.error || err?.error?.message || 'Request failed.';
        Swal.fire({
          title: 'Create failed',
          text: msg,
          icon: 'error',
          background: '#1e1b1b',
          color: '#fecaca',
          confirmButtonColor: '#ef4444'
        });
      }
    });
  }

  reset() {
    this.id = '';
    this.name = '';
    this.description = '';
    this.severity = 'MAJOR';
  }
}
