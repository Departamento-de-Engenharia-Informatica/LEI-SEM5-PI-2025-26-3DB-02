import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

import { ComplementaryTaskCategoryService } from '../services/complementary-task-category.service';

@Component({
  standalone: true,
  selector: 'app-category-delete',
  imports: [CommonModule, FormsModule],
  templateUrl: './delete-category.component.html',
  styleUrls: ['./delete-category.component.scss']
})
export class DeleteCategoryComponent {
  private service = inject(ComplementaryTaskCategoryService);
  code = '';

  onDelete(): void {
    Swal.fire({
      title: 'Confirm Deletion',
      text: `Delete category "${this.code}"?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, delete'
    }).then(result => {
      if (result.isConfirmed) {
        this.service.delete(this.code).subscribe({
          next: () =>
            Swal.fire('Deleted!', 'Category removed.', 'success'),
          error: (err: any) =>
            Swal.fire('Error', err?.error?.error ?? 'Delete failed', 'error')
        });
      }
    });
  }
}
