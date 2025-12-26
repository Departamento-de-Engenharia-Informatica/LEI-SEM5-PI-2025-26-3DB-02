import {Routes} from '@angular/router';

export const vesselVisitsExecutionRoutes: Routes = [
    {
      path: '',
      loadComponent: () =>
        import('./vessel-visits-execution-page.component').then(m => m.VesselVisitExecutionPageComponent),
      children: [
        {
          path: 'complete',
          loadComponent: () =>
            import('./pages/vve-complete.component').then(m => m.VveCompleteComponent)
        }
      ]
    }
  ]
;
