import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '',
    loadComponent: () =>
      import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent)
  },
  { path: 'vessels',
    loadComponent: () =>
      import('./features/vessels/pages/list.component').then(m => m.ListComponent)
  },
  { path: 'vessel-types',
    loadComponent: () =>
      import('./features/vessel-types/pages/list.component').then(m => m.ListComponent)
  },
  { path: 'docks',
    loadComponent: () =>
      import('./features/docks/pages/list.component').then(m => m.ListComponent)
  },
  { path: 'storage-areas',
    loadComponent: () =>
      import('./features/storage-areas/pages/list.component').then(m => m.ListComponent)
  },
  { path: 'resources',
    loadComponent: () =>
      import('./features/resources/pages/list.component').then(m => m.ListComponent)
  },
  {
    path: 'operational-staff',
    loadChildren: () =>
      import('./features/operational-staff/operational-staff.routes').then(
        (m) => m.operationalStaffRoutes
      )
  },
  {
    path: 'qualifications',
    loadChildren: () =>
      import('./features/qualifications/qualifications.routes').then(
        (m) => m.qualificationsRoutes
      )
  },
  { path: 'shipping-agents/orgs',
    loadComponent: () =>
      import('./features/shipping-agents/pages/org-list.component').then(m => m.OrgListComponent)
  },
  { path: 'shipping-agents/reps',
    loadComponent: () =>
      import('./features/shipping-agents/pages/rep-list.component').then(m => m.RepListComponent)
  },
  { path: 'vessel-visits',
    loadComponent: () =>
      import('./features/vessel-visits/pages/list.component').then(m => m.ListComponent)
  },
  { path: '**', redirectTo: '' }

];
