// activate/activate.component.ts
import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from '@auth0/auth0-angular';
import { NgIf } from '@angular/common';
import { catchError, finalize, first, of, switchMap } from 'rxjs';

@Component({
  selector: 'app-activate',
  standalone: true,
  imports: [NgIf],
  template: `
    <div class="page">
      <div class="card" role="status" aria-live="polite" aria-busy="false">
        <div class="header">
          <div class="logo" aria-hidden="true">🔐</div>
          <h1>Activate Your Account</h1>
          <p class="subtitle">Securely complete your first access.</p>
        </div>

        <!-- Loading -->
        <div *ngIf="loading" class="state">
          <div class="spinner" aria-hidden="true"></div>
          <p>Validating your access…</p>
        </div>

        <!-- Success -->
        <div *ngIf="!loading && ok" class="state success" role="alert">
          <div class="icon" aria-hidden="true">✅</div>
          <h2>Account activated</h2>
          <p>Your account has been successfully activated. You can now use the application.</p>
          <button class="btn primary" (click)="goToApp()">Open application</button>
        </div>

        <!-- Error -->
        <div *ngIf="!loading && error" class="state error" role="alert">
          <div class="icon" aria-hidden="true">⚠️</div>
          <h2>Activation failed</h2>
          <p>{{ error }}</p>
          <div class="actions">
            <button class="btn" (click)="retry()">Try again</button>
            <button class="btn ghost" (click)="contactSupport()">Contact support</button>
          </div>
          <p class="tiny">Tip: ensure you’re signed in with the same email that received the activation link.</p>
        </div>
      </div>

      <footer class="footnote">
        <span>Having issues?</span>
        <a href="#" (click)="contactSupport(); $event.preventDefault()">Get help</a>
      </footer>
    </div>
  `,
  styles: [`
    :host { display: block; min-height: 100vh; color: #f9fafb; }
    .page {
      min-height: 100vh;
      display: grid;
      grid-template-rows: 1fr auto;
      justify-items: center;
      align-items: center;
      background: transparent;
      padding: 24px 0;
    }
    .card {
      backdrop-filter: blur(12px);
      background: rgba(15, 23, 42, 0.85);
      border: 1px solid rgba(255,255,255,0.15);
      border-radius: 20px;
      padding: 40px 32px;
      width: min(640px, calc(100% - 40px));
      box-shadow: 0 12px 40px rgba(0,0,0,0.6);
      color: #f3f4f6;
    }
    .header { text-align: center; margin-bottom: 20px; }
    .logo { font-size: 36px; margin-bottom: 10px; }
    h1 {
      margin: 0 0 6px;
      font-size: 24px;
      font-weight: 700;
      letter-spacing: .3px;
      color: #ffffff;
    }
    .subtitle {
      margin: 0;
      color: #d1d5db;
      font-size: 15px;
    }
    .state {
      text-align: center;
      padding: 8px 8px 2px;
      color: #e5e7eb;
    }
    .spinner {
      width: 32px; height: 32px; margin: 10px auto 14px;
      border-radius: 50%;
      border: 3px solid rgba(255,255,255,.25);
      border-top-color: #60a5fa;
      animation: spin 1s linear infinite;
    }
    .icon { font-size: 30px; margin-bottom: 10px; }
    .success h2 { color: #4ade80; margin: 0 0 4px; font-size: 18px; font-weight: 600; }
    .error h2 { color: #f87171; margin: 0 0 4px; font-size: 18px; font-weight: 600; }
    .actions {
      display: flex;
      gap: 12px;
      justify-content: center;
      margin-top: 16px;
      flex-wrap: wrap;
    }
    .btn {
      appearance: none;
      border: 1px solid rgba(255,255,255,.25);
      background: rgba(31,41,55,.75);
      color: #f9fafb;
      padding: 10px 16px;
      border-radius: 10px;
      cursor: pointer;
      transition: .2s ease transform, .2s ease background, .2s ease border;
    }
    .btn:hover {
      transform: translateY(-1px);
      border-color: rgba(255,255,255,.4);
      background: rgba(55,65,81,.85);
    }
    .btn.primary {
      border-color: transparent;
      background: linear-gradient(90deg, #8b5cf6, #06b6d4);
      color: white;
      font-weight: 600;
    }
    .btn.ghost { background: transparent; }
    .tiny {
      color: #cbd5e1;
      font-size: 13px;
      margin-top: 12px;
    }
    .footnote {
      text-align: center;
      padding: 18px 0 28px;
      color: #cbd5e1;
      font-size: 13px;
    }
    .footnote a {
      color: #a78bfa;
      text-decoration: underline;
    }
    .success .btn.primary {
      margin-top: 16px;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    @media (prefers-color-scheme: light) {
      .page { background: #f3f4f6; color: #111827; }
      .card { background: #ffffff; border-color: #e5e7eb; color: #1f2937; }
      h1 { color: #111827; }
      .subtitle { color: #6b7280; }
      .btn { color: #111827; }
      .tiny, .footnote { color: #6b7280; }
    }
  `]
})
export class ActivateComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private http = inject(HttpClient);
  private auth = inject(AuthService);

  loading = true;
  ok = false;
  error: string | null = null;
  rawToken = '';

  private readonly API_ACTIVATE_URL = '/api/auth/activate';

  ngOnInit(): void {
    this.rawToken = this.route.snapshot.queryParamMap.get('token') ?? '';
    if (!this.rawToken) {
      this.loading = false;
      this.error = 'Activation token is missing from the link.';
      return;
    }

    // Ensure the user is authenticated; if not, redirect to log in and then back here.
    this.auth.isAuthenticated$
      .pipe(
        first(),
        switchMap(isAuth => {
          if (!isAuth) {
            this.auth.loginWithRedirect({
              appState: { target: `/activate?token=${encodeURIComponent(this.rawToken)}` }
            });
            return of(null); // stop here for now
          }
          return this.callBackend();
        })
      )
      .subscribe();
  }

  private callBackend() {
    this.loading = true;
    this.error = null;
    this.ok = false;

    return this.auth.getAccessTokenSilently()
      .pipe(
        switchMap(token => {
          const headers = new HttpHeaders({ Authorization: `Bearer ${token}` });
          return this.http.post(this.API_ACTIVATE_URL, { token: this.rawToken }, { headers });
        }),
        first(),
        catchError(err => {
          const msg = err?.error?.detail || err?.error?.title || 'Activation failed.';
          this.error = this.mapErrorMessage(String(msg));
          return of(null);
        }),
        finalize(() => {
          if (!this.error) this.ok = true;
          this.loading = false;
        })
      );
  }

  retry() {
    this.callBackend().subscribe();
  }

  goToApp() {
    // Change to your app’s main route/dashboard:
    window.location.href = '/';
  }

  contactSupport() {
    // Replace by opening your support portal or mailto:
    window.location.href = 'mailto:support@apba.pt?subject=Activation%20assistance';
  }

  private mapErrorMessage(apiMsg: string): string {
    const m = apiMsg.toLowerCase();
    if (m.includes('invalid token')) return 'The activation link is invalid.';
    if (m.includes('expired')) return 'The activation link has expired. Please request a new one.';
    if (m.includes('already')) return 'This activation link has already been used.';
    if (m.includes('mismatch')) return 'Your signed-in session does not match the activation link.';
    if (m.includes('not found')) return 'We could not find a user associated with this link.';
    return apiMsg;
  }
}
