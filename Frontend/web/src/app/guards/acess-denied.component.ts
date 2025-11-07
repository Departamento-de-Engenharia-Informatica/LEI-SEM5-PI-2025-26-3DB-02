import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIf } from '@angular/common';
import { ActivatedRoute } from '@angular/router';

@Component({
  standalone: true,
  selector: 'app-access-denied',
  imports: [RouterLink, NgIf],
  template: `
    <section class="wrap">
      <div class="card">
        <div class="icon">
          <!-- Inline SVG lock (sem libs) -->
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <defs>
              <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-opacity=".95"/>
                <stop offset="1" stop-opacity=".8"/>
              </linearGradient>
            </defs>
            <rect x="14" y="28" width="36" height="28" rx="6" ry="6" fill="url(#g)"></rect>
            <path d="M20 28v-6a12 12 0 1 1 24 0v6h-6v-6a6 6 0 1 0 -12 0v6z" fill="currentColor" opacity=".9"/>
            <circle cx="32" cy="42" r="4" fill="#fff"/>
            <rect x="31" y="46" width="2" height="7" rx="1" fill="#fff"/>
          </svg>
        </div>

        <h1>Access Denied</h1>
        <p>You do not have permission to view this page.</p>

        <p class="reason" *ngIf="reason">
          <strong>Reason:</strong>
          <span>{{ reason === 'inactive' ? ' Your account is inactive.' : ' Insufficient privileges.' }}</span>
        </p>

        <a class="btn" routerLink="/app">⟵ Back to Home</a>
      </div>
    </section>
  `,
  styles: [`
    :host { display:block; }

    .wrap{
      min-height: calc(100vh - 120px);
      display:flex; align-items:center; justify-content:center;
      padding: 4rem 1rem;
      background:
        radial-gradient(1200px 600px at 10% -20%, #dbeafe 0%, transparent 60%),
        radial-gradient(900px 500px at 110% 120%, #e9d5ff 0%, transparent 55%),
        linear-gradient(180deg, #e6f0ff, #cfe1ff);
    }

    .card{
      width: min(520px, 92vw);
      text-align:center;
      padding: 2.75rem 2.25rem;
      border-radius: 16px;
      border: 1px solid rgba(255,255,255,.35);
      background: rgba(255,255,255,.55);
      backdrop-filter: blur(8px);
      box-shadow: 0 20px 40px rgba(2, 6, 23, .10);
      animation: fadeIn .35s ease-out;
    }

    .icon{
      width: 86px; height: 86px;
      margin: 0 auto 1rem auto;
      color: #ef4444;
      background: #fff;
      border-radius: 999px;
      display:grid; place-items:center;
      box-shadow: 0 10px 20px rgba(239,68,68,.25);
    }
    .icon svg{ width: 44px; height: 44px; color:#0f172a }
    .icon svg rect{ fill: #ef4444; }

    h1{
      margin: .25rem 0 .5rem 0;
      font-size: clamp(1.6rem, 2.2vw, 2rem);
      font-weight: 800;
      color: #991b1b;
      letter-spacing: .2px;
    }

    p{
      margin: 0 0 1.25rem 0;
      color: #334155;
      font-size: 1.05rem;
    }

    .reason{
      background: rgba(255,255,255,.7);
      border: 1px solid rgba(2,6,23,.06);
      padding: .65rem .9rem;
      border-radius: 8px;
      margin-bottom: 1.5rem;
      color:#475569;
    }

    .btn{
      display:inline-block;
      padding: .7rem 1.2rem;
      border-radius: 10px;
      background: #0f172a;
      color:#fff;
      font-weight: 700;
      text-decoration: none;
      box-shadow: 0 8px 20px rgba(15,23,42,.25);
      transition: transform .15s ease, box-shadow .15s ease, background .15s ease;
    }
    .btn:hover{
      transform: translateY(-1px);
      background: #111827;
      box-shadow: 0 10px 22px rgba(15,23,42,.3);
    }

    @keyframes fadeIn{
      from{ opacity:0; transform: translateY(6px); }
      to  { opacity:1; transform: translateY(0); }
    }
  `]
})
export class AcessDeniedComponent {
  reason: string | null = null;

  constructor(route: ActivatedRoute) {
    route.queryParamMap.subscribe(p => this.reason = p.get('reason'));
  }
}
