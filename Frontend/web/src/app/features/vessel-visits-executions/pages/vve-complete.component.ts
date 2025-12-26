import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { VesselVisitExecutionService } from '../services/vessel-visit-execution.service';
import { VesselVisitExecutionDto } from '../models/vessel-visits-execution.dto';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-vve-complete',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './vve-complete.component.html',
  styleUrls: ['./vve-complete.component.scss']
})
export class VveCompleteComponent implements OnInit {
  private service = inject(VesselVisitExecutionService);

  vveId: string = '';
  unberthTime: string = '';
  departureTime: string = '';
  availableVves: VesselVisitExecutionDto[] = [];
  loading = false;

  get selectedVve() {
    return this.availableVves.find(v => v.id === this.vveId);
  }

  ngOnInit() {
    this.loadActiveExecutions();
  }

  loadActiveExecutions() {
    this.service.listAll().subscribe({
      next: (list) => {
        this.availableVves = list.filter(v => v.status !== 'completed');
      }
    });
  }

  onComplete() {
    this.loading = true;

    const payload = {
      actualUnberthTime: new Date(this.unberthTime).toISOString(),
      actualDepartureTime: new Date(this.departureTime).toISOString()
    };

    this.service.complete(this.vveId, payload).subscribe({
      next: () => {
        this.loading = false;

        Swal.fire({
          title: 'Success!',
          text: 'Vessel Visit Execution closed and audited successfully.',
          icon: 'success',
          background: '#0f172a',
          color: '#eaf2ff',
          confirmButtonColor: '#1d4ed8',
          confirmButtonText: 'Great'
        });

        this.resetForm();
        this.loadActiveExecutions();
      },
      error: (err) => {
        this.loading = false;
        const errorMessage = err.error?.error || 'Pending cargo operations found.';

        Swal.fire({
          title: 'Cannot Complete VVE',
          text: errorMessage,
          icon: 'error',
          background: '#1e1b1b',
          color: '#fecaca',
          confirmButtonColor: '#ef4444',
          confirmButtonText: 'I understand'
        });
      }
    });
  }

  resetForm() {
    this.vveId = '';
    this.unberthTime = '';
    this.departureTime = '';
  }
}
