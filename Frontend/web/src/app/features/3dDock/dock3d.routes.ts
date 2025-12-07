import { Routes } from '@angular/router';

export const dock3dRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./dock3d-page.component').then(m => m.Dock3dPageComponent),
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'create'
      },
      {
        path: 'create',
        loadComponent: () =>
          import('./pages/create.component').then(m => m.Dock3dCreateComponent)
      },
      {
        path: 'select',
        loadComponent: () =>
          import('./pages/select.component').then(m => m.Dock3dSelectComponent)
      },
      {
        path: 'view',
        loadComponent: () =>
          import('./pages/view.component').then(m => m.Dock3dViewComponent)
      },
    ]
  }
];
