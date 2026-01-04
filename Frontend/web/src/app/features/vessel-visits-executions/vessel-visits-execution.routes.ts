import {Routes} from '@angular/router';

export const vesselVisitsExecutionRoutes: Routes = [
    {
      path: '',
      loadComponent: () =>
        import('./vessel-visits-execution-page.component').then(m => m.VesselVisitExecutionPageComponent),
      children: [
        {
          path: 'create',
          loadComponent: () =>
            import('./pages/vve-create.component').then(m => m.VveCreateComponent),
        },
        {
          path: 'complete',
          loadComponent: () =>
            import('./pages/vve-complete.component').then(m => m.VveCompleteComponent)
        },
        {
          path: 'search',
          loadComponent: () =>
            import('./pages/vve-search.component').then(m => m.VveSearchComponent),
        },
        {
          path: 'executed-operations',
          loadComponent: () =>
            import('./pages/vve-executed-operations.component').then(m => m.VveExecutedOperationsComponent),
        }
      ]
    }
  ]
;
