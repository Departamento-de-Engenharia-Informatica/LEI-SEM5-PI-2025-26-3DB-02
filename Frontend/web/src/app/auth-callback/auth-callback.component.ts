import { Component, OnInit } from '@angular/core';
import { AuthService } from '@auth0/auth0-angular';
import {filter, of, take} from 'rxjs';
import {Router} from '@angular/router';
import {catchError} from 'rxjs/operators';
import {LogService} from '../core/log.service';

@Component({
  standalone: true,
  selector: 'app-auth-callback',
  template: `
    <section class="wrap">
      <div class="card">
        <div class="icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="5" y="11" width="14" height="11" rx="2" ry="2"></rect>
            <path d="M17 9V7a5 5 0 00-10 0v4"></path>
          </svg>
        </div>

        <h1>Authentication Complete</h1>
        <p>Securing your session and redirecting you to the application...</p>
      </div>
    </section>
  `,
  styles: [`
    :host {
      display: block;
      min-height: 100vh;
    }
    .wrap {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 4rem 1rem;
      background: transparent;
    }

    .card {
      width: min(480px, 92vw);
      text-align: center;
      padding: 2.75rem 2.25rem;
      border-radius: 16px;
      border: 1px solid rgba(255, 255, 255, .14);
      background: rgba(17, 24, 39, .78);
      color: #e5e7eb;
      backdrop-filter: blur(8px);
      box-shadow: 0 18px 40px rgba(2, 6, 23, .45);
    }

    .icon {
      width: 86px;
      height: 86px;
      margin: 0 auto 1rem;
      color: #34d399;
      background: rgba(255, 255, 255, .9);
      border-radius: 999px;
      display: grid;
      place-items: center;
      box-shadow: 0 10px 20px rgba(52, 211, 153, .35);
    }

    .icon svg {
      width: 44px;
      height: 44px;
      color: #0f172a;
    }

    h1 {
      margin: .25rem 0 .5rem;
      font-size: clamp(1.6rem, 2.2vw, 2rem);
      font-weight: 800;
      color: #a7f3d0;
      letter-spacing: .2px;
    }
    p {
      margin: 0 0 1.25rem;
      color: #cbd5e1;
      font-size: 1.05rem;
    }

    @media (prefers-color-scheme: light) {
      .card {
        background: #ffffffee;
        color: #0f172a;
        border-color: #e5e7eb;
      }
      p {
        color: #334155;
      }
    }
  `]
})
export class AuthCallbackComponent {
  constructor(auth: AuthService, router: Router, logService: LogService) {
    logService.logAccessAttempt('/app/login-success', 'Login', 'User successfully logged in via Auth0').pipe(
      catchError(() => of(null))
    ).subscribe();
    auth.isAuthenticated$
      .pipe(filter(Boolean), take(0))
      .subscribe(() => router.navigateByUrl('/app/home'));
  }
}
