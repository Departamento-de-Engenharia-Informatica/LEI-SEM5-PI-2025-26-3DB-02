import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { AccountStatusService } from '../core/account-status.service';

@Injectable({ providedIn: 'root' })
export class InactiveBlockGuard implements CanActivate {
  constructor(private account: AccountStatusService, private router: Router) {}

  canActivate(): boolean | UrlTree {
    return this.account.snapshot.inactive ? this.router.parseUrl('/login') : true;
  }
}
