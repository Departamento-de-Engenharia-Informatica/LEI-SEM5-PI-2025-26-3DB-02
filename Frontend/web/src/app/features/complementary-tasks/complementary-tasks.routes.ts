import { Routes } from '@angular/router';

export const complementaryTasksRoutes: Routes = [
    {
      path: '',
      loadComponent: () =>
        import('./complementary-tasks-page.component').then(m => m.ComplementaryTasksPageComponent),
      children: [
        {
          path: '',
          loadComponent: () =>
            import('./pages/list.component').then(m => m.ComplementaryTasksListComponent)
        },
        {
          path: 'create',
          loadComponent: () =>
            import('./pages/create.component').then(m => m.CreateTaskComponent)
        },
        {
          path: 'edit',
          loadComponent: () =>
            import('./pages/edit.component').then(m => m.EditTaskComponent)
        },

        /** ===================== CATEGORIES ===================== */
        {
          path: 'categories/getCategories',
          loadComponent: () =>
            import('./pages/get-category-by-code.component').then(m => m.GetCategoryByCodeComponent)
        },
        {
          path: 'categories/update',
          loadComponent: () =>
            import('./pages/update-category.component').then(m => m.UpdateCategoryComponent)
        },
        {
          path: 'categories/delete',
          loadComponent: () =>
            import('./pages/delete-category.component').then(m => m.DeleteCategoryComponent)
        },
        {
          path: 'categories/create',
          loadComponent: () =>
            import('./pages/create-category.component').then(m => m.CreateCategoryComponent)
        }
      ]
    }
  ]
;
