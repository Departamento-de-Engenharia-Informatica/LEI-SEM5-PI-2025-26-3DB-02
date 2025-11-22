import { Routes } from '@angular/router';

export const orgRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./org-page.component').then(o => o.OrgPageComponent),
    children: [
      {
        path: 'new',
        loadComponent: () =>
          import('./pages/create.component').then(o => o.OrgCreateComponent),
      },
      {
        path: '',
        loadComponent: () =>
          import('./pages/list.component').then(o => o.OrgListComponent)
      },
      {
        path: 'delete',
        loadComponent: () =>
          import('./pages/delete.component').then(o => o.OrgDeleteComponent),
      },
      {
        path: 'edit',
        loadComponent: () =>
          import('./pages/edit.component').then(o => o.OrgEditComponent),
      },
      /*  {
         path: '',
         loadComponent: () =>
           import('./pages/list.component').then(o => o.OrgListComponent)
       }

       {
         path: 'new',
         loadComponent: () =>
           import('./pages/create.component').then(o => o.OrgCreateComponent),
       },
       {
         path: 'edit',
         loadComponent: () =>
           import('./pages/edit.component').then(o => o.OrgEditComponent),
       },
       {
         path: 'delete',
         loadComponent: () =>
           import('./pages/delete.component').then(o => o.OrgDeleteComponent),
       },
       /*

        */
    ]
  }
];
