import {Routes} from '@angular/router';

export const operationsPlansRoutes: Routes = [
    {
      path: '',
      loadComponent: () =>
        import('./operations-plans-page.component').then(m => m.OperationsPlansPageComponent),
      children: [
        {
          path: 'resource-utilization',
          loadComponent: () =>
            import('./pages/resource-utilization.component').then(m => m.ResourceUtilizationComponent)
        }
      ]
    }
  ]
;
