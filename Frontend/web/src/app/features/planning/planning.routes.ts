import {Routes} from '@angular/router';

export const planningRoutes: Routes = [
    {
      path: '',
      loadComponent: () =>
        import('./planning-page.component').then(m => m.PlanningPageComponent),
      children: [
        {
          path: '',
          loadComponent: () =>
            import('./pages/daily.component').then(m => m.DailyScheduleComponent)
        },
        {
          path: 'daily-other-algorithms',
          loadComponent: () =>
            import('./pages/daily-other-algorithms.component').then(m => m.DailyOtherAlgorithmsComponent)
        },
        {
          path: 'rebalance-docks',
          loadComponent: () =>
            import('./pages/rebalance-docks.component').then(m => m.RebalanceDocksComponent)
        },
        {
          path: 'daily-generic',
          loadComponent: () =>
            import('./pages/daily-genetic.component').then(m => m.DailyGeneticComponent)
        }
      ]
    }
  ]
;
