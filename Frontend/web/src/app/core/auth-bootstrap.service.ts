import { Injectable } from '@angular/core';
import { AuthService } from '@auth0/auth0-angular';
import { HttpClient } from '@angular/common/http';
import { Router, NavigationEnd } from '@angular/router';
import { RoleService } from './role.service';
import { EMPTY, combineLatest } from 'rxjs';
import { catchError, distinctUntilChanged, filter, first, map, startWith, switchMap, tap, withLatestFrom } from 'rxjs/operators';

type MeResponse = { email: string; roles: string[]; active?: boolean };

@Injectable({ providedIn: 'root' })
export class AuthBootstrapService {
  constructor(
    private auth: AuthService,
    private http: HttpClient,
    private roles: RoleService,
    private router: Router
  ) {}

  private isChromeSuppressed(url: string): boolean {
    return url.startsWith('/activate') || url.startsWith('/login');
  }

  init() {
    const routeSuppressed$ = this.router.events.pipe(
      startWith(null),
      filter(e => e === null || e instanceof NavigationEnd),
      map(() => this.router.url.split('?')[0]),
      map(url => this.isChromeSuppressed(url)),
      distinctUntilChanged()
    );

    combineLatest([this.auth.isAuthenticated$, routeSuppressed$]).pipe(
      filter(([isAuth, suppressed]) => isAuth && !suppressed),
      switchMap(() =>
        this.http.get<MeResponse>('/api/auth/me').pipe(
          tap(me => this.roles.setRoles(me.roles ?? [])),
          withLatestFrom(routeSuppressed$),
          catchError(() => {
            return EMPTY;
          })
        )
      )
    ).subscribe({
      error: () => {}
    });

    this.auth.isAuthenticated$.pipe(
      filter(v => !v),
      first()
    ).subscribe(() => this.roles.setRoles([]));
  }
}
