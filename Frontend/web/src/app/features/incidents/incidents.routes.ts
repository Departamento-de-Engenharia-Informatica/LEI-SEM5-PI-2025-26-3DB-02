import { Routes } from '@angular/router';

export const incidentsRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/incidents-page.component').then(m => m.IncidentsPageComponent),
    children: [
      {
        path: 'create',
        loadComponent: () =>
          import('./pages/incident-create.component').then(m => m.IncidentCreateComponent)
      },
      {
        path: 'update',
        loadComponent: () =>
          import('./pages/incident-update.component').then(m => m.IncidentUpdateComponent)
      },
      {
        path: 'resolve',
        loadComponent: () =>
          import('./pages/incident-resolve.component').then(m => m.IncidentResolveComponent)
      },
      {
        path: 'vve-links',
        loadComponent: () =>
          import('./pages/incident-vve-links.component').then(m => m.IncidentVveLinksComponent)
      },
      {
        path: 'search',
        loadComponent: () =>
          import('./pages/incidents-search.component').then(m => m.IncidentsSearchComponent)
      }
    ]
  }
];
