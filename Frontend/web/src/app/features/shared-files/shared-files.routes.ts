import { Routes } from '@angular/router';

export const sharedFilesRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./shared-files-page.component')
        .then(m => m.SharedFilesPageComponent),

    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/shared-files.component')
            .then(m => m.SharedFilesComponent),
      },
      {
        path: 'upload',
        loadComponent: () =>
          import('./pages/upload-file.component')
            .then(m => m.UploadFileComponent),
      }
    ]
  }
];
