import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, Router, UrlTree } from '@angular/router';
import { MeService } from '../core/me.service';
import { map } from 'rxjs/operators';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class RoleGuard implements CanActivate {
  constructor(private me: MeService, private router: Router) {}

  canActivate(route: ActivatedRouteSnapshot): Observable<boolean | UrlTree> {
    const required: string[] = route.data['roles'] ?? [];

    return this.me.getMe().pipe(
      map(u => {
        if (!u.active) {
          this.router.navigate(['/access-denied'], { queryParams: { reason: 'inactive' }, replaceUrl: true });
          return false;
        }
        if (required.length === 0) return true;

        const ok = u.roles?.some(r => required.some(req => r.toLowerCase() === req.toLowerCase()));
        if (!ok) {
          this.router.navigate(['/access-denied'], { queryParams: { reason: 'forbidden' }, replaceUrl: true });
          return false;
        }
        return true;
      })
    );
  }
}
