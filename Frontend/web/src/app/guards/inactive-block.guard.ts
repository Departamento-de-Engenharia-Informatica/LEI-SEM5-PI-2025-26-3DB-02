import { Injectable } from '@angular/core';
import { CanActivate, CanActivateChild, ActivatedRouteSnapshot, Router, UrlTree } from '@angular/router';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { AccountStatusService } from '../core/account-status.service';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

type MeResponse = { email: string; roles: string[]; active?: boolean };

@Injectable({ providedIn: 'root' })
export class InactiveBlockGuard implements CanActivate, CanActivateChild {
  constructor(
    private account: AccountStatusService,
    private router: Router,
    private http: HttpClient
  ) {}

  canActivate(route: ActivatedRouteSnapshot): Observable<boolean | UrlTree> | boolean | UrlTree {
    const allowInactive = !!route.data?.['allowInactive'];

    if (this.account.snapshot.inactive && !allowInactive) {
      return this.router.parseUrl('/access-denied?reason=inactive');
    }

    if (this.account.snapshot.inactive && allowInactive) return true;

    if (this.account.snapshot.checked) return true;

    return this.http.get<MeResponse>('/api/auth/me').pipe(
      map(_ => {
        this.account.markActive();
        return true;
      }),
      catchError((err: HttpErrorResponse) => {
        if (err.status === 403 && String(err.error?.title || '').toLowerCase() === 'inactive') {
          this.account.markInactive(err.error?.detail);
          return of(allowInactive ? true : this.router.parseUrl('/access-denied?reason=inactive'));
        }
        return of(true);
      })
    );
  }

  canActivateChild(childRoute: ActivatedRouteSnapshot) {
    return this.canActivate(childRoute);
  }
}
