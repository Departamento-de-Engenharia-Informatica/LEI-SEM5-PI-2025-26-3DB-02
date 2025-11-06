import { Routes } from '@angular/router';

export const operationalStaffRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./operational-staff-page.component').then(m => m.OperationalStaffPageComponent),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/list.component').then(m => m.ListComponent)
      },
      {
        path: 'new',
        loadComponent: () =>
          import('./pages/create.component').then(m => m.OperationalStaffCreateComponent)
      },
      {
        path: 'edit-contact',
        loadComponent: () =>
          import('./pages/edit-contact.component').then(m => m.OperationalStaffEditContactComponent)
      },
      {
        path: 'availability',
        loadComponent: () =>
          import('./pages/availability.component').then(m => m.OperationalStaffAvailabilityComponent)
      },
      {
        path: 'activate',
        loadComponent: () =>
          import('./pages/activate.component').then(m => m.OperationalStaffActivateComponent)
      },
      {
        path: 'qualifications',
        loadComponent: () =>
          import('./pages/qualifications.component').then(m => m.OperationalStaffQualificationsComponent)
      },
      {
        path: 'shifts',
        loadComponent: () =>
          import('./pages/shifts.component').then(m => m.OperationalStaffShiftsComponent)
      },
    ]
  }
];
