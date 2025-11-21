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
