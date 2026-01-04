import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

import { ComplementaryTaskCategoryService } from '../services/complementary-task-category.service';
import { IComplementaryTaskCategoryDTO } from '../models/complementary-tasks.dto';

@Component({
  standalone: true,
  selector: 'app-category-create',
  imports: [CommonModule, FormsModule],
  templateUrl: './create-category.component.html',
  styleUrls: ['./create-category.component.scss']
})
export class CreateCategoryComponent {
  private service = inject(ComplementaryTaskCategoryService);

  category: IComplementaryTaskCategoryDTO = {
    code: '',
    name: '',
    description: '',
    duration: undefined
  };

  loading = false;

  onCreate(): void {
    if (!this.category.code || !this.category.name || !this.category.description) {
      Swal.fire('Validation', 'Please fill all required fields.', 'warning');
      return;
    }

    this.loading = true;

    this.service.create(this.category).subscribe({
      next: (res) => {
        this.loading = false;
        Swal.fire('Created!', 'Category created successfully.', 'success');
        // Optionally reset form
        this.category = { code: '', name: '', description: '', duration: undefined };
      },
      error: (err: any) => {
        this.loading = false;
        Swal.fire(
          'Error',
          err?.error?.error ?? 'Creation failed',
          'error'
        );
      }
    });
  }
}
