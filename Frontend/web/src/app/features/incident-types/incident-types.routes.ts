import { Routes } from '@angular/router';

export const incidentTypesRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./incident-types-page.component').then(m => m.IncidentTypesPageComponent),
    children: [
      {
        path: 'create',
        loadComponent: () =>
          import('./pages/incident-type-create.component').then(m => m.IncidentTypeCreateComponent)
      },
      {
        path: 'list',
        loadComponent: () =>
          import('./pages/incident-types-list.component').then(m => m.IncidentTypesListComponent)
      },
      {
        path: 'update',
        loadComponent: () =>
          import('./pages/incident-type-update.component').then(m => m.IncidentTypeUpdateComponent)
      }
    ]
  }
];
