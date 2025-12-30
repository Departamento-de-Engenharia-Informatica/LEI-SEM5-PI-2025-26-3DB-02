import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

import { ComplementaryTaskCategoryService } from '../services/complementary-task-category.service';
import { IComplementaryTaskCategoryDTO } from '../models/complementary-tasks.dto';

@Component({
  standalone: true,
  selector: 'app-category-update',
  imports: [CommonModule, FormsModule],
  templateUrl: './update-category.component.html',
  styleUrls: ['./update-category.component.scss']
})
export class UpdateCategoryComponent {
  private service = inject(ComplementaryTaskCategoryService);

  category: IComplementaryTaskCategoryDTO = {
    code: '',
    name: '',
    description: ''
  };

  loading = false;

  onUpdate(): void {
    this.loading = true;

    this.service.update(this.category.code, this.category).subscribe({
      next: () => {
        this.loading = false;
        Swal.fire('Updated!', 'Category updated successfully.', 'success');
      },
      error: (err: any) => {
        this.loading = false;
        Swal.fire(
          'Error',
          err?.error?.error ?? 'Update failed',
          'error'
        );
      }
    });
  }
}
