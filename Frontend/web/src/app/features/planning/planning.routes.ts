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
          path: 'daily-heuristics',
          loadComponent: () =>
            import('./pages/daily-heuristics.component').then(m => m.DailyScheduleHeuristicsComponent)
        }
      ]
    }
  ]
;
