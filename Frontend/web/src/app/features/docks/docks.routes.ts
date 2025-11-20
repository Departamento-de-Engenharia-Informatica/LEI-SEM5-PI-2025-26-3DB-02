import { Routes } from '@angular/router';

export const docksRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./docks-page.component').then(m => m.DocksPageComponent),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/list.component').then(m => m.DockListComponent)
      },
      {
        path: 'new',
        loadComponent: () =>
          import('./pages/create.component').then(m => m.CreateDockComponent)
      },
      {
        path: 'edit',
        loadComponent: () =>
          import('./pages/edit.component').then(m => m.EditDockComponent)
      },
      {
        path: 'delete',
        loadComponent: () =>
          import('./pages/delete.component').then(m => m.DockDeleteComponent)
      },
    ]
  }
];
