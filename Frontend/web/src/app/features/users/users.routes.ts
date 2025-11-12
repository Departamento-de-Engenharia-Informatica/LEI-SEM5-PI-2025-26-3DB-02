import { Routes } from '@angular/router';

export const usersRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./users-page.component').then(m => m.UsersPageComponent),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/list.component').then(m => m.ListComponent)
      },
      {
        path: 'new',
        loadComponent: () =>
          import('./pages/create.component').then(m => m.CreateComponent)
      },
      {
        path: 'edit',
        loadComponent: () =>
          import('./pages/edit.component').then(m => m.EditComponent)
      }
    ]
  }
];
