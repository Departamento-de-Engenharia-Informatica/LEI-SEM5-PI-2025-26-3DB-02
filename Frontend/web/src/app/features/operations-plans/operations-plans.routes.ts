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
        },
        {
          path: 'list-OperationPlans',
          loadComponent: () =>
            import('./pages/operation-plans-list.component').then(m => m.OperationPlansListComponent)
        },
        {
          path: 'update-OperationPlan',
          loadComponent: () =>
            import('./pages/operation-plan-update.component').then(m => m.OperationPlanUpdateComponent)
        },
        {
          path: 'missing-plans',
          loadComponent: () =>
            import('./pages/missing-plans.component').then(m => m.MissingPlansComponent)
        }

      ]
    }
  ]
;
