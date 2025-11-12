import { Routes } from '@angular/router';

export const resourceRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./resource-page.component').then(m => m.ResourcesPageComponent),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/list.component').then(m => m.ResourceListComponent)
      },
      {
        path: 'new',
        loadComponent: () =>
          import('./pages/create.component').then(m => m.ResourceCreateComponent)
      },
      {
        path: 'edit',
        loadComponent: () =>
          import('./pages/edit.component').then(m => m.ResourceEditComponent)
      },
      {
        path: 'delete',
        loadComponent: () =>
          import('./pages/delete.component').then(m => m.ResourceDeleteComponent)
      },
    ]
  }
];
