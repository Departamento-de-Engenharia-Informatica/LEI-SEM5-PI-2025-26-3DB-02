import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

import { ComplementaryTaskCategoryService } from '../services/complementary-task-category.service';
import { IComplementaryTaskCategoryDTO } from '../models/complementary-tasks.dto';

@Component({
  standalone: true,
  selector: 'app-category-get-by-code',
  imports: [CommonModule, FormsModule],
  templateUrl: './get-category-by-code.component.html',
  styleUrls: ['./get-category-by-code.component.scss']
})
export class GetCategoryByCodeComponent {
  private service = inject(ComplementaryTaskCategoryService);

  code = '';
  loading = false;
  category?: IComplementaryTaskCategoryDTO;

  onSearch(): void {
    this.loading = true;

    this.service.getByCode(this.code).subscribe({
      next: (data: IComplementaryTaskCategoryDTO) => {
        this.category = data;
        this.loading = false;
      },
      error: (err: any) => {
        this.loading = false;
        Swal.fire(
          'Not Found',
          err?.error?.error ?? 'Category not found',
          'error'
        );
      }
    });
  }
}
