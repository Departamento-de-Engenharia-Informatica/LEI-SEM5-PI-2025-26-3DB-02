import { Routes } from '@angular/router';
import { AuthGuard } from '@auth0/auth0-angular';
import { LoggedInRedirectGuard } from './guards/logged-in-redirect.guard';
import {InactiveBlockGuard} from './guards/inactive-block.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },

  {
    path: 'login',
    canActivate: [LoggedInRedirectGuard],
    loadComponent: () => import('./login/login.component').then(m => m.LoginComponent)
  },

  {
    path: 'callback',
    loadComponent: () => import('./auth-callback/auth-callback.component')
      .then(m => m.AuthCallbackComponent)
  },

  {
    path: 'app',
    canActivate: [AuthGuard, InactiveBlockGuard],
    loadComponent: () => import('./shell/shell.component').then(m => m.ShellComponent),
    canActivateChild: [AuthGuard],
    children: [
      { path: '', redirectTo: 'home', pathMatch: 'full' },          // <= important
      { path: 'home', loadComponent: () => import('./features/home/home.component').then(m => m.HomeComponent) },

      { path: 'vessels',        loadComponent: () => import('./features/vessels/pages/list.component').then(m => m.ListComponent) },
      { path: 'vessel-types',   loadComponent: () => import('./features/vessel-types/pages/list.component').then(m => m.ListComponent) },
      { path: 'docks',          loadComponent: () => import('./features/docks/pages/list.component').then(m => m.ListComponent) },
      { path: 'storage-areas',  loadComponent: () => import('./features/storage-areas/pages/list.component').then(m => m.ListComponent) },
      { path: 'resources',      loadComponent: () => import('./features/resources/pages/list.component').then(m => m.ListComponent) },

      {
        path: 'operational-staff',
        loadChildren: () => import('./features/operational-staff/operational-staff.routes')
          .then(m => m.operationalStaffRoutes)
      },

      {
        path: 'qualifications',
        loadChildren: () => import('./features/qualifications/qualifications.routes')
          .then(m => m.qualificationsRoutes)
      },

      { path: 'shipping-agents/orgs', loadComponent: () => import('./features/shipping-agents/pages/org-list.component').then(m => m.OrgListComponent) },
      { path: 'shipping-agents/reps', loadComponent: () => import('./features/shipping-agents/pages/rep-list.component').then(m => m.RepListComponent) },
      { path: 'vessel-visits',        loadComponent: () => import('./features/vessel-visits/pages/list.component').then(m => m.ListComponent) },
      { path: 'users',        loadComponent: () => import('./features/users/pages/list.component').then(m => m.ListComponent) }
    ]
  },

  { path: '**', redirectTo: 'login' }
];
