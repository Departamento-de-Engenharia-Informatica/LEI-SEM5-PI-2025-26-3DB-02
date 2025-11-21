import { Routes } from '@angular/router';

export const StorageAreasRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./storage-areas-page.component').then(m => m.StorageAreasPageComponent),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/list.component').then(m => m.StorageAreaListComponent),
      },
      {
        path: 'new',
        loadComponent: () =>
          import('./pages/create.component').then(m => m.StorageAreaCreateComponent)
      },
      {
        path: 'edit',
        loadComponent: () =>
          import('./pages/edit.component').then(m => m.StorageAreaEditComponent)
      },
      {
        path: 'delete',
        loadComponent: () =>
          import('./pages/delete.component').then(m => m.StorageAreaDeleteComponent)
      },
    ]
  }
];
