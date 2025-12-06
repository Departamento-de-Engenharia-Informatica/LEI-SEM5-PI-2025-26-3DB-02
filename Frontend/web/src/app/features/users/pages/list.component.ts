// src/app/features/users/pages/list.component.ts
import {Component, inject, OnInit, signal} from '@angular/core';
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
export class ListComponent implements OnInit {
  private users = inject(UserService);

  // LIST ALL
  items = signal<UserDto[]>([]);
  loadingAll = signal(false);
  errorAll = signal<string | null>(null);

// NOVO: Controla se a lista é visível ou não
  listVisible = signal(false);

  // Carrega os dados automaticamente, mas NÃO mostra a lista
  ngOnInit() {
    this._loadData();
  }

  // Ação do botão "Show List"
  onShowList() {
    this.listVisible.set(true); // Agora sim, mostra a tabela
    this._loadData(); // Garante que os dados estão frescos
  }

  private _loadData() {
    this.loadingAll.set(true);
    this.users.listAll().subscribe({
      next: res => {
        this.items.set(res ?? []);
        this.loadingAll.set(false);
      },
      error: (e: HttpErrorResponse) => {
        // Opcional: só mostra erro visual se a lista estiver aberta
        if (this.listVisible()) {
          this.errorAll.set(this.readError(e));
        }
        this.loadingAll.set(false);
      }
    });
  }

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
    const inputVal = this.idInput().trim();

    if (!inputVal) {
      this.errorById.set('Provide a user ID or Number.');
      return;
    }

    let idToSearch = inputVal;

    if (this.items().length > 0 && /^\d+$/.test(inputVal)) {
      const index = parseInt(inputVal, 10) - 1;

      const userAtIndex = this.items()[index];

      if (userAtIndex) {
        idToSearch = userAtIndex.id;
      } else {
        this.errorById.set(`User with ID: ${inputVal} not found in current list.`);
        return;
      }
    }

    this.loadingById.set(true);
    this.errorById.set(null);

    this.users.getById(idToSearch).subscribe({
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
