import { Routes } from '@angular/router';

export const vesselTypesRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./vessel-types-page.component').then(m => m.VesselTypesPageComponent),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/list.component').then(m => m.VesselTypeListComponent)
      },
      {
        path: 'new',
        loadComponent: () =>
          import('./pages/create.component').then(m => m.VesselTypeCreateComponent)
      },
      {
        path: 'edit',
        loadComponent: () =>
          import('./pages/edit.component').then(m => m.VesselTypeEditComponent)
      },
      {
        path: 'delete',
        loadComponent: () =>
          import('./pages/delete.component').then(m => m.VesselTypeDeleteComponent)
      },
    ]
  }
];
