import {Routes} from '@angular/router';

export const vesselVisitsRoutes: Routes = [
    {
      path: '',
      loadComponent: () =>
        import('./vessel-visits-page.component').then(m => m.VesselVisitPageComponent),
      children: [
        {
          path: '',
          loadComponent: () =>
            import('./pages/list.component').then(m => m.VesselVisitListComponent)
        },
        {
          path: 'get-by-id',
          loadComponent: () =>
            import('./pages/get-by-id.component').then(m => m.VesselVisitGetByIdComponent)
        },
        {
          path: 'search',
          loadComponent: () =>
            import('./pages/search.component').then(m => m.VesselVisitSearchComponent)
        },
        {
          path: 'create',
          loadComponent: () =>
            import('./pages/create.component').then(m => m.VesselVisitCreateComponent)
        },
        /*
        {
          path: 'edit',
          loadComponent: () =>
            import('./pages/edit-in-progress.component').then(m => m.VesselVisitEditComponent)
        },
        {
          path: 'submit',
          loadComponent: () =>
            import('./pages/submit.component').then(m => m.VesselVisitSubmitComponent)
        },
        {
          path: 'approve',
          loadComponent: () =>
            import('./pages/approve.component').then(m => m.VesselVisitApproveComponent)
        },
        {
          path: 'reject',
          loadComponent: () =>
            import('./pages/reject.component').then(m => m.VesselVisitRejectComponent)
        },
        {
          path: 'cancel',
          loadComponent: () =>
            import('./pages/cancel.component').then(m => m.VesselVisitCancelComponent)
        },
        {
          path: 'delete',
          loadComponent: () =>
            import('./pages/delete.component').then(m => m.VesselVisitDeleteComponent)
        },
         */

      ]
    }
  ]
;
