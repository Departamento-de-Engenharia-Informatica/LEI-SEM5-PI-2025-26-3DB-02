import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {FormsModule, NgForm} from '@angular/forms';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { ComplementaryTasksService } from '../services/complementary-tasks.service';

@Component({
  selector: 'app-create-task',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './create.component.html',
  styleUrls: ['./create.component.scss']
})
export class CreateTaskComponent {
  private service = inject(ComplementaryTasksService);
  private router = inject(Router);

  loading = false;

  task = {
    category: {
      code: ''
    },
    responsibleTeam: '',
    startTime: '',
    status: ' ',
    vveId: ''
  };

  onSubmit(form: NgForm) {
    this.loading = true;
    this.service.createTask(this.task).subscribe({
      next: () => {
        this.loading = false;
        Swal.fire({
          title: 'Success!',
          text: 'Task created successfully.',
          icon: 'success',
          background: '#0b1220',
          color: '#eaf2ff'
        }).then(() => {
          this.resetForm(form);
        });
      },
      error: (err) => {
        this.loading = false;
        const errorMessage = err.error?.error || err.error || 'Invalid task data.';
        Swal.fire({
          title: 'Error',
          text: errorMessage,
          icon: 'error',
          background: '#1e1b1b',
          color: '#fecaca'
        });
      }
    });
  }

  resetForm(form: NgForm) {
    form.resetForm({
      status: ' ',
      category: { code: '' }
    });

    this.task = {
      category: { code: '' },
      responsibleTeam: '',
      startTime: '',
      status: ' ',
      vveId: ''
    };

    Swal.fire({
      title: 'Form Cleared',
      text: 'All fields have been reset.',
      icon: 'info',
      timer: 1500,
      showConfirmButton: false,
      toast: true,
      position: 'top-end',
      background: '#0b1220',
      color: '#eaf2ff'
    });
  }
}
