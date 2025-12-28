import {Routes} from '@angular/router';

export const operationsPlansRoutes: Routes = [
    {
      path: '',
      loadComponent: () =>
        import('./operations-plans-page.component').then(m => m.OperationsPlansPageComponent),
      children: [
        {
          path: '',
          loadComponent: () =>
            import('./pages/preview.component').then(m => m.OperationPlansPreviewComponent)
        },
        {
          path: 'save',
          loadComponent: () =>
            import('./pages/save.component').then(m => m.OperationPlansSaveComponent)
        },
        {
          path: 'resource-utilization',
          loadComponent: () =>
            import('./pages/resource-utilization.component').then(m => m.ResourceUtilizationComponent)
        }
      ]
    }
  ]
;
