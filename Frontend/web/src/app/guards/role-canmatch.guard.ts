import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, Router, UrlTree } from '@angular/router';
import { MeService } from '../core/me.service';
import { map } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { LogService } from '../core/log.service';

@Injectable({ providedIn: 'root' })
export class RoleGuard implements CanActivate {
  constructor(
    private me: MeService,
    private router: Router,
    private logService: LogService
  ) {}

  canActivate(route: ActivatedRouteSnapshot): Observable<boolean | UrlTree> {
    const required: string[] = route.data['roles'] ?? [];
    const targetUrl = '/app/' + this.getDeepestRoutePath(route);

    const log = (result: 'Granted' | 'Denied', reason: string) => {
      this.logService.logAccessAttempt(targetUrl, result, reason).subscribe({
        error: err => console.error('Failed to log access attempt:', err)
      });
    };

    return this.me.getMe().pipe(
      map(u => {
        const userRoles = u.roles || [];

        if (!u.active) {
          log('Denied', 'Inactive account');
          this.router.navigate(['/access-denied'], { queryParams: { reason: 'inactive' }, replaceUrl: true });
          return false;
        }

        if (required.length === 0) {
          log('Granted', 'No roles required');
          return true;
        }

        const ok = userRoles.some(r => required.some(req => r.toLowerCase() === req.toLowerCase()));

        if (!ok) {
          log('Denied', `Insufficient privileges. Required: ${required.join(',')}. Actual: ${userRoles.join(',')}`);
          this.router.navigate(['/access-denied'], { queryParams: { reason: 'forbidden' }, replaceUrl: true });
          return false;
        }

        log('Granted', `Roles OK. Required: ${required.join(',')}`);
        return true;
      })
    );
  }

  private getDeepestRoutePath(route: ActivatedRouteSnapshot): string {
    let url = '';
    let currentRoute: ActivatedRouteSnapshot | null = route;

    while (currentRoute) {
      const segment = currentRoute.url.map(s => s.path).join('/');
      if (segment) {
        url = segment + (url ? '/' + url : '');
      }
      currentRoute = currentRoute.parent;
    }

    return url.replace(/^\/+|\/+$/g, '').replace(/^app\//, '');
  }
}
