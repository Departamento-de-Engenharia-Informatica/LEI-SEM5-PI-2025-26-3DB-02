import {Injectable} from '@angular/core';
import {AuthService} from '@auth0/auth0-angular';
import {HttpClient, HttpErrorResponse} from '@angular/common/http';
import {catchError, filter, switchMap, tap} from 'rxjs/operators';
import {EMPTY} from 'rxjs';
import {RoleService} from './role.service';
import {AccountStatusService} from './account-status.service';

type MeResponse = { email: string; roles: string[]; active?: boolean };

@Injectable({providedIn: 'root'})
export class AuthBootstrapService {
  constructor(
    private auth: AuthService,
    private http: HttpClient,
    private roles: RoleService,
    private account: AccountStatusService
  ) {
  }

  init() {
    this.auth.isAuthenticated$
      .pipe(
        filter(Boolean),
        switchMap(() =>
          this.http.get<MeResponse>('/api/auth/me').pipe(
            tap(me => this.roles.setRoles(me.roles ?? [])),
            catchError((err: HttpErrorResponse) => {
              if (err.status === 403 && (err.error?.title + '').toLowerCase() === 'inactive') {
                const msg = err.error?.detail || 'Your account is inactive.';
                this.account.markInactive(msg);
                alert(msg);
                return EMPTY;
              }
              return EMPTY;
            })
          )
        )
      )
      .subscribe();

    this.auth.isAuthenticated$
      .pipe(filter(v => !v))
      .subscribe(() => this.roles.setRoles([]));
  }
}
