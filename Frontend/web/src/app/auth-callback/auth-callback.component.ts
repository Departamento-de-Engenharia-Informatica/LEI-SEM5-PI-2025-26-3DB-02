import { Component, OnInit } from '@angular/core';
import { AuthService } from '@auth0/auth0-angular';
import {filter, take} from 'rxjs';
import {Router} from '@angular/router';

@Component({
  standalone: true,
  selector: 'app-auth-callback',
  template: `<p>Signing you in…</p>`
})
export class AuthCallbackComponent {
  constructor(auth: AuthService, router: Router) {
    auth.isAuthenticated$
      .pipe(filter(Boolean), take(0))
      .subscribe(() => router.navigateByUrl('/app/home'));
  }
}
