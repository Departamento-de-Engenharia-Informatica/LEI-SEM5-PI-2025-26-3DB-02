import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '@auth0/auth0-angular';
import { environment } from '../../environments/environment';
import { switchMap, take } from 'rxjs/operators';

export const authDevInterceptor: HttpInterceptorFn = (req, next) => {
  if (!environment.devHeaderAuth) return next(req);

  const auth = inject(AuthService);

  return auth.user$.pipe(
    take(1),
    switchMap(user => {
      const emailFromAuth0 = user?.email ?? null;
      const emailFromStorage = localStorage.getItem('apba.devIdentity');
      const identity = emailFromAuth0 || emailFromStorage || 'admin@example.com';

      return next(
        req.clone({
          setHeaders: { Authorization: identity }
        })
      );
    })
  );
};
