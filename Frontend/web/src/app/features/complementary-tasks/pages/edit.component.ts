import { IComplementaryTaskDTO } from '../models/complementary-tasks.dto';
import Swal from 'sweetalert2';
import {Component, inject, OnInit} from '@angular/core';
import {ComplementaryTasksService} from '../services/complementary-tasks.service';
import {Router} from '@angular/router';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';

@Component({
  selector: 'app-complementary-tasks-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './edit.component.html',
  styleUrls: ['./edit.component.scss']
})
export class EditTaskComponent implements OnInit {
  private service = inject(ComplementaryTasksService);
  protected router = inject(Router);
  private stateTask: IComplementaryTaskDTO | null = null;

  loading = false;
  taskList: IComplementaryTaskDTO[] = [];

  task: IComplementaryTaskDTO = {
    id: '',
    category: { code: '', name: '' },
    responsibleTeam: '',
    startTime: '',
    status: '',
    vveId: '',
    impactsOperations: false
  };

  constructor() {
    const state = history.state as { task: IComplementaryTaskDTO };
    if (state && state.task) {
      this.stateTask = state.task;
    }
  }

  ngOnInit() {
    this.service.listTasks({ vveId: '', status: '', vesselName: '' }).subscribe({
      next: (data) => {
        this.taskList = data;
        if (this.stateTask) {
          this.selectTask(this.stateTask);
        }
      },
      error: () => console.error('Failed to load task list')
    });
  }

  private selectTask(taskData: IComplementaryTaskDTO) {
    this.task = JSON.parse(JSON.stringify(taskData));

    if (this.task.startTime) {
      this.task.startTime = new Date(this.task.startTime).toISOString().slice(0, 16);
    }
  }

  onTaskSelectChange(taskId: string) {
    const selected = this.taskList.find(t => t.id === taskId);
    if (selected) {
      this.selectTask(selected);
    }
  }

  onUpdate() {
    this.loading = true;
    this.service.updateTask(this.task).subscribe({
      next: () => {
        this.loading = false;
        Swal.fire({
          title: 'Updated!',
          text: 'The task has been successfully modified.',
          icon: 'success',
          background: '#0b1220', color: '#eaf2ff'
        }).then(() => {
          this.resetEdit();
          this.loadAllTasks();
        });
      },
      error: (err: any) => {
        this.loading = false;
        const message = err.error?.error || 'Could not update the task.';

        Swal.fire({
          title: 'Update Failed',
          text: message,
          icon: 'error',
          background: '#1e1b1b',
          color: '#fecaca'
        });
      }
    });
  }

  resetEdit() {
    this.task = {
      id: '',
      category: { code: '', name: '' },
      responsibleTeam: '',
      startTime: '',
      status: '',
      vveId: '',
      impactsOperations: false
    };

    Swal.fire({
      title: 'Cleared',
      icon: 'info',
      timer: 1000,
      showConfirmButton: false,
      toast: true,
      position: 'top-end',
      background: '#0b1220',
      color: '#eaf2ff'
    });
  }

  loadAllTasks() {
    this.service.listTasks({ vveId: '', status: '', vesselName: '' }).subscribe({
      next: (data) => this.taskList = data
    });
  }
}
