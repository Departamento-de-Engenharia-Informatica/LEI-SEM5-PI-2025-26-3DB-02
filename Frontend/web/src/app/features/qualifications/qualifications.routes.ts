import { Routes } from '@angular/router';

export const qualificationsRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./qualifications-page.component').then(m => m.QualificationsPageComponent),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/list.component').then(m => m.ListComponent)
      },
      {
        path: 'new',
        loadComponent: () =>
          import('./pages/create.component').then(m => m.QualificationCreateComponent)
      },
      {
        path: 'edit',
        loadComponent: () =>
          import('./pages/edit.component').then(m => m.QualificationEditComponent)
      },
      {
        path: 'delete',
        loadComponent: () =>
          import('./pages/delete.component').then(m => m.QualificationDeleteComponent)
      },
    ]
  }
];
