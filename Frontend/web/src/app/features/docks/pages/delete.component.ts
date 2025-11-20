import {Component, inject, OnInit} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { DockService } from '../services/dock.service';

@Component({
  selector: 'app-dock-delete',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './delete.component.html',
  styleUrls: ['./delete.component.scss']
})
export class DockDeleteComponent implements OnInit {
  private fb = inject(FormBuilder);
  private svc = inject(DockService);
  private router = inject(Router);

  successMessage: string | null = null;
  errorMessage: string | null = null;

  form = this.fb.group({
    id: ['', [Validators.required, Validators.minLength(1)]],
  });

  docks: { id: string }[] = [];

  ngOnInit() {
    this.svc.listAll().subscribe({
      next: (docks) => {
        this.docks = docks;
      },
      error: (_) => {
        this.errorMessage = 'Failed to load docks.';
      }
    });
  }

  submit() {
    if (this.form.invalid) return;

    const id = this.form.value.id!;
    const ok = window.confirm(`Are you sure you want to delete dock "${id}"?`);
    if (!ok) return;

    this.svc.delete(id).subscribe({
      next: () => {
        this.successMessage = `Dock "${id}" deleted successfully.`;
        this.errorMessage = null;
        alert(this.successMessage);
        this.router.navigate(['/app/docks/delete']);
      },
      error: err => {
        const msg =
          err?.error?.detail ||
          err?.error?.message ||
          err?.message ||
          'Error deleting dock';
        this.errorMessage = msg;
        this.successMessage = null;
        alert(msg);
      },
    });
  }

  cancel() {
    this.router.navigate(['/app/docks/delete']);
  }
}
