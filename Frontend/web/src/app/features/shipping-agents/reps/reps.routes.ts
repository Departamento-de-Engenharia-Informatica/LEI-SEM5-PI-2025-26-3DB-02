import { Routes } from '@angular/router';

export const repRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./reps-page.component').then(o => o.RepsPageComponent),
    children: [
      {
        path: 'new',
        loadComponent: () =>
          import('./pages/create.component').then(o => o.CreateRepComponent),
      },
      {
        path: 'edit',
        loadComponent: () =>
          import('./pages/edit.component').then(m => m.RepEditComponent)
      },
      {
        path: 'delete',
        loadComponent: () =>
          import('./pages/delete.component').then(m => m.RepDeleteComponent)
      },
      {
        path: '',
        loadComponent: () =>
          import('./pages/list.component').then(o => o.RepListComponent)
      },
      {
        path: '',
        redirectTo: 'new',
        pathMatch: 'full'
      }
    ]
  }
];
