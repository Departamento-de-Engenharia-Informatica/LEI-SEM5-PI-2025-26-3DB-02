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
        }
      ]
    }
  ]
;
