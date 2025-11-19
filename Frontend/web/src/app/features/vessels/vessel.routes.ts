import { Routes } from '@angular/router';

export const VesselRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./vessel-page.component').then(m => m.VesselPageComponent),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/list.component').then(m => m.VesselListComponent)
      },
      {
        path: 'new',
        loadComponent: () =>
          import('./pages/create.component').then(m => m.VesselCreateComponent)
      },
      {
        path: 'edit',
        loadComponent: () =>
          import('./pages/edit.component').then(m => m.VesselEditComponent)
      },
      {
        path: 'delete',
        loadComponent: () =>
          import('./pages/delete.component').then(m => m.VesselDeleteComponent)
      },
    ]
  }
];
