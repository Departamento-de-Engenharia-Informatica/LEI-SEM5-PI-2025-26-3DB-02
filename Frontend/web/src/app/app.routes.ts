import { RoleGuard } from './guards/role-canmatch.guard';
import { AccessDeniedComponent } from './guards/access-denied.component';
import { LoggedInRedirectGuard } from './guards/logged-in-redirect.guard';
import { AuthGuard } from '@auth0/auth0-angular';
import { InactiveBlockGuard } from './guards/inactive-block.guard';
import { Routes } from '@angular/router';
import { ActivateComponent } from './guards/activate.component';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },

  { path: 'login', loadComponent: () => import('./login/login.component').then(m => m.LoginComponent),
    canActivate: [LoggedInRedirectGuard] },

  { path: 'access-denied', component: AccessDeniedComponent },

  { path: 'activate', component: ActivateComponent },

  { path: 'callback',
    loadComponent: () => import('./auth-callback/auth-callback.component').then(m => m.AuthCallbackComponent) },

  {
    path: 'app',
    canActivate: [AuthGuard],
    loadComponent: () => import('./shell/shell.component').then(m => m.ShellComponent),
    canActivateChild: [AuthGuard, InactiveBlockGuard],
    children: [
      { path: '', redirectTo: 'home', pathMatch: 'full' },
      { path: 'home', data: { allowInactive: true }, loadComponent: () => import('./features/home/home.component').then(m => m.HomeComponent) },

      { path: 'vessels',
        canActivate: [RoleGuard], data: { roles: ['PortAuthorityOfficer'] },
        loadChildren: () => import('./features/vessels/vessel.routes').then(m => m.VesselRoutes) },

      { path: 'vessel-types',
        canActivate: [RoleGuard], data: { roles: ['PortAuthorityOfficer'] },
        loadChildren: () => import('./features/vessel-types/vessel-types.routes').then(m => m.vesselTypesRoutes) },

      { path: 'docks',
        canActivate: [RoleGuard], data: { roles: ['PortAuthorityOfficer'] },
        loadChildren: () => import('./features/docks/docks.routes').then(m => m.docksRoutes) },

      { path: 'storage-areas',
        canActivate: [RoleGuard], data: { roles: ['PortAuthorityOfficer'] },
        loadChildren: () => import('./features/storage-areas/storage-areas.routes').then(m => m.StorageAreasRoutes) },

      { path: 'resources',
        canActivate: [RoleGuard], data: { roles: ['LogisticsOperator'] },
        loadChildren: () => import('./features/resources/resource.routes').then(m => m.resourceRoutes) },

      { path: 'operational-staff',
        canActivate: [RoleGuard], data: { roles: ['LogisticsOperator'] },
        loadChildren: () => import('./features/operational-staff/operational-staff.routes').then(m => m.operationalStaffRoutes) },

      { path: 'qualifications',
        canActivate: [RoleGuard], data: { roles: ['LogisticsOperator'] },
        loadChildren: () => import('./features/qualifications/qualifications.routes').then(m => m.qualificationsRoutes) },

      { path: 'shipping-agents/orgs',
        canActivate: [RoleGuard], data: { roles: ['PortAuthorityOfficer'] },
        loadChildren: () => import('./features/shipping-agents/orgs/org.routes').then(m => m.orgRoutes) },

      { path: 'shipping-agents/reps',
        canActivate: [RoleGuard], data: { roles: ['PortAuthorityOfficer'] },
        loadChildren: () => import('./features/shipping-agents/reps/reps.routes').then(m => m.repRoutes) },

      { path: 'sharedFiles',
        canActivate: [RoleGuard], data: { roles: ['PortAuthorityOfficer', 'LogisticsOperator', 'Administrator'] },
        loadChildren: () => import('./features/shared-files/shared-files.routes').then(m => m.sharedFilesRoutes) },

      { path: 'operations-plans',
        canActivate: [RoleGuard], data: { roles: ['LogisticsOperator'] },
        loadChildren: () => import('./features/operations-plans/operations-plans.routes').then(m => m.operationsPlansRoutes) },

      { path: 'vessel-visits',
        canActivate: [RoleGuard], data: { roles: ['PortAuthorityOfficer','ShippingAgentRepresentative'] },
        loadChildren: () => import('./features/vessel-visits/vessel-visits.routes').then(m => m.vesselVisitsRoutes) },

      { path: 'vessel-visits-executions',
        canActivate: [RoleGuard], data: { roles: ['LogisticsOperator'] },
        loadChildren: () => import('./features/vessel-visits-executions/vessel-visits-execution.routes').then(m => m.vesselVisitsExecutionRoutes) },

      { path: 'complementary-tasks',
        canActivate: [RoleGuard], data: { roles: ['LogisticsOperator'] },
        loadChildren: () => import('./features/complementary-tasks/complementary-tasks.routes').then(m => m.complementaryTasksRoutes) },

      { path: 'incident-types',
        canActivate: [RoleGuard], data: { roles: ['LogisticsOperator'] },
        loadChildren: () => import('./features/incident-types/incident-types.routes').then(m => m.incidentTypesRoutes) },

      { path: 'incidents',
        canActivate: [RoleGuard], data: { roles: ['LogisticsOperator'] },
        loadChildren: () => import('./features/incidents/incidents.routes').then(m => m.incidentsRoutes) },

      { path: 'planning',
        canActivate: [RoleGuard], data: { roles: ['LogisticsOperator', 'PortAuthorityOfficer'] },
        loadChildren: () => import('./features/planning/planning.routes').then(m => m.planningRoutes) },

      { path: '3dDock',
        canActivate: [RoleGuard], data: { roles: ['PortAuthorityOfficer'] },
        loadChildren: () => import('./features/3dDock/dock3d.routes').then(m => m.dock3dRoutes) },

      { path: 'users',
        canActivate: [RoleGuard], data: { roles: ['Administrator'] },
        loadChildren: () => import('./features/users/users.routes').then(m => m.usersRoutes) },

      { path: 'user-profile', data: { allowInactive: true }, loadComponent: () => import('./features/user-profile/user-profile.component').then(m => m.UserProfileComponent) }
    ]
  },

  { path: '**', redirectTo: 'login' }
];
