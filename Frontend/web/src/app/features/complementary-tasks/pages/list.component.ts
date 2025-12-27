import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import { ComplementaryTasksService } from '../services/complementary-tasks.service';
import {ComplementaryTaskFilters, IComplementaryTaskDTO} from '../models/complementary-tasks.dto';
import { Router } from '@angular/router';

@Component({
  selector: 'app-complementary-tasks-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.scss']
})
export class ComplementaryTasksListComponent {
  private service = inject(ComplementaryTasksService);
  private router = inject(Router);
  filters: ComplementaryTaskFilters = { vveId: '', status: '', vesselName: '' };
  tasks: IComplementaryTaskDTO[] = [];
  loading = false;
  submitted = false;

  onSearch() {
    this.submitted = true;
    this.loading = true;
    this.service.listTasks(this.filters).subscribe({
      next: (data) => {
        this.tasks = data;
        this.loading = false;

        Swal.fire({
          title: 'Tasks Filtered',
          text: `Found ${this.tasks.length} task(s) matching your criteria.`,
          icon: 'success',
          timer: 2000,
          showConfirmButton: false,
          background: '#0b1220',
          color: '#eaf2ff',
          toast: true,
          position: 'top-end'
        });
      },
      error: (err) => {
        this.loading = false;
        Swal.fire({
          title: 'Error',
          text: err.error?.error || 'Failed to load tasks',
          icon: 'error',
          background: '#1e1b1b',
          color: '#fecaca',
          confirmButtonColor: '#ef4444'
        });
      }
    });
  }

  getStatusClass(status: string): string {
    const s = status.toLowerCase();
    if (s.includes('ongoing')) return 'badge-status started';
    if (s.includes('completed')) return 'badge-status completed';
    if (s.includes('canceled') || s.includes('cancelled')) return 'badge-status delayed';
    return 'badge-status scheduled';
  }

  resetFilters() {
    this.filters = {
      vveId: '',
      status: '',
      vesselName: ''
    };
    this.onSearch();
    this.submitted = false;

    Swal.fire({
      title: 'Filters reseted',
      icon: 'info',
      timer: 1000,
      showConfirmButton: false,
      toast: true,
      position: 'top-end',
      background: '#0b1220',
      color: '#eaf2ff'
    });
  }

  editTask(task: IComplementaryTaskDTO) {
    // Verifique se o caminho está exatamente igual ao definido nas rotas
    this.router.navigate(['/app/complementary-tasks/edit'], {
      state: { task: task }
    });
  }
}
