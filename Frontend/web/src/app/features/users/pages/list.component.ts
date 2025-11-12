// src/app/features/users/pages/list.component.ts
import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { UserDto } from '../models/user.dto';
import { UserService } from '../services/user.service';

@Component({
  selector: 'app-user-list',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.scss']
})
export class ListComponent {
  private users = inject(UserService);

  // LIST ALL
  items = signal<UserDto[]>([]);
  loadingAll = signal(false);
  errorAll = signal<string | null>(null);

  loadAll() {
    this.loadingAll.set(true);
    this.errorAll.set(null);

    this.users.listAll().subscribe({
      next: res => {
        this.items.set(res ?? []);
        this.loadingAll.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.errorAll.set(this.readError(e));
        this.loadingAll.set(false);
      }
    });
  }

  // BY ID
  idInput = signal('');
  resultById = signal<UserDto | null>(null);
  loadingById = signal(false);
  errorById = signal<string | null>(null);

  onIdInput(v: string) { this.idInput.set(v); }

  fetchById() {
    const id = this.idInput().trim();
    if (!id) {
      this.errorById.set('Provide a user id.');
      return;
    }

    this.loadingById.set(true);
    this.errorById.set(null);

    this.users.getById(id).subscribe({
      next: res => {
        this.resultById.set(res);
        this.loadingById.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.errorById.set(this.readError(e));
        this.loadingById.set(false);
      }
    });
  }

  private readError(e: HttpErrorResponse): string {
    return e.error?.detail || e.error?.message || e.message || 'Request failed';
  }
}
