import {Component} from '@angular/core';
import {RouterLink} from '@angular/router';
import {NgFor, NgIf, NgStyle} from '@angular/common';
import {InViewDirective} from '../../shared/in-view.directive';

type Member = { name: string; role: string; avatar?: string; linkedin?: string; github?: string };

// @ts-ignore
@Component({
  standalone: true,
  selector: 'app-home',
  imports: [RouterLink, NgFor, NgIf, NgStyle, InViewDirective],
  template: `
    <!-- HERO -->
    <section class="hero" aria-label="APBA SmartPort hero">
      <div class="hero-bg"></div>
      <div class="hero-overlay"></div>
      <div class="hero-inner">
        <div class="glass" appInView="up">
          <h1>APBA SmartPort</h1>
          <p>Coordination of maritime operations & resource allocation</p>
          <a routerLink="/app/vessel-visits" class="btn">View Vessel Visits</a>
        </div>
      </div>
      <div class="hero-wave" aria-hidden="true"></div>
    </section>

    <!-- FEATURE PANELS -->
    <section class="panels">
      <article class="panel dark" appInView="left">
        <div class="panel-inner">
          <h2>Real-time Coordination</h2>
          <p>Live visibility over vessel visits, dock slots and resource usage.</p>
          <a routerLink="/app/vessel-visits" class="link">Open Vessel Visits →</a>
        </div>
      </article>
      <article class="panel light" appInView="right" [delay]="120">
        <div class="panel-inner">
          <h2>Secure by Design</h2>
          <p>External authentication with Auth0 and strict role-based access.</p>
          <a routerLink="/app/users" class="link">Manage Users & Roles →</a>
        </div>
      </article>
    </section>

    <!-- METRICS -->
    <section class="metrics" aria-label="Key metrics">
      <div class="metric" appInView="left" [delay]="120">
        <div class="num">~60%</div>
        <div class="label">Faster turnaround</div>
      </div>
      <div class="metric" appInView="left" [delay]="240">
        <div class="num">24/7</div>
        <div class="label">Operational visibility</div>
      </div>
      <div class="metric" appInView="left" [delay]="360">
        <div class="num">0</div>
        <div class="label">Passwords stored</div>
      </div>
      <div class="metric" appInView="left" [delay]="480">
        <div class="num">5</div>
        <div class="label">Members building it</div>
      </div>
    </section>

    <!-- THREE.JS PORT -->
    <!-- THREE.JS PORT -->
    <section class="three-wrap" aria-label="3D Port visualisation">
      <h2 class="section-title" appInView="right" [delay]="120"> 3D Port Visualization</h2>
      <p class="section-sub" appInView="right" [delay]="240"> Interactive view of terminals, cranes and vessel positions.</p>

      <div class="frame" appInView="up" [delay]="360">
        <iframe
          class="three-iframe"
          src="/assets/three-port/index.html"
          title="3D Port"
          loading="lazy">
        </iframe>
      </div>
    </section>

    <!-- TEAM -->
    <section class="team" aria-label="Development team">
      <h2 appInView="up" [delay]="120">The Team</h2>
      <p class="team-sub" appInView="up" [delay]="240">People behind APBA SmartPort</p>

      <div class="team-grid" appInView="up" [delay]="360">
        <article class="member" *ngFor="let m of members">
          <div class="avatar" [ngStyle]="{'background-image': 'url(' + (m.avatar || placeholder) + ')'}"></div>
          <h3>{{ m.name }}</h3>
          <p class="role">{{ m.role }}</p>
          <div class="links" *ngIf="m.linkedin || m.github">
            <a *ngIf="m.linkedin" [href]="m.linkedin" target="_blank" rel="noopener">LinkedIn</a>
            <a *ngIf="m.github" [href]="m.github" target="_blank" rel="noopener">GitHub</a>
          </div>
        </article>
      </div>
    </section>

    <!-- CTA FINAL -->
    <section class="cta" appInView="up" [delay]="120">
      <div class="cta-card">
        <h2>Ready to streamline port operations?</h2>
        <p>Plan, assign and monitor — all in one place.</p>
        <a routerLink="/app" class="btn">Open Dashboard</a>
      </div>
    </section>
  `,
  styles: [`
    :host {
      display: block;
    }

    /* ---------- HERO ---------- */
    .hero {
      position: relative;
      min-height: 60vh;
      border-radius: 18px;
      margin: 16px;
      overflow: hidden;
      box-shadow: 0 18px 40px rgba(2, 6, 23, .18);
      isolation: isolate;
    }

    .hero-bg {
      position: absolute;
      inset: 0;
      background: url('/assets/image/port.png') center/cover no-repeat;
      transform: scale(1.02);
      filter: saturate(1.05) contrast(1.02);
    }

    .hero-overlay {
      position: absolute;
      inset: 0;
      background: radial-gradient(1200px 600px at 20% 0%, rgba(29, 78, 216, .45) 0%, transparent 60%),
      linear-gradient(180deg, rgba(2, 6, 23, .60), rgba(2, 6, 23, .25));
      mix-blend-mode: multiply;
    }

    .hero-inner {
      position: relative;
      z-index: 1;
      min-height: 60vh;
      display: grid;
      place-items: center;
      padding: 2.5rem 1rem;
    }

    .glass {
      text-align: center;
      max-width: 640px;
      width: min(92vw, 640px);
      padding: 2.2rem 2rem;
      background: rgba(255, 255, 255, .15);
      border: 1px solid rgba(255, 255, 255, .35);
      border-radius: 16px;
      backdrop-filter: blur(10px);
      color: #fff;
      animation: fadeIn .35s ease-out;
      box-shadow: 0 20px 40px rgba(2, 6, 23, .25);
    }

    .glass h1 {
      margin: 0 0 .5rem;
      font-size: clamp(2rem, 4vw, 3rem);
      font-weight: 900;
      letter-spacing: .3px;
      text-shadow: 0 6px 18px rgba(0, 0, 0, .35);
    }

    .glass p {
      margin: 0 0 1.25rem;
      font-size: clamp(1rem, 1.6vw, 1.15rem);
      opacity: .95;
    }

    .btn {
      display: inline-block;
      padding: .85rem 1.35rem;
      border-radius: 12px;
      background: #1d4ed8;
      color: #fff;
      text-decoration: none;
      font-weight: 800;
      box-shadow: 0 10px 24px rgba(29, 78, 216, .35);
      transition: transform .15s ease, box-shadow .15s ease, background .15s ease;
    }

    .btn:hover {
      transform: translateY(-1px);
      background: #1e40af;
      box-shadow: 0 12px 28px rgba(30, 64, 175, .4);
    }

    .hero-wave {
      position: absolute;
      left: 0;
      right: 0;
      bottom: -1px;
      height: 72px;
      background: radial-gradient(120px 120px at 10% 0, rgba(255, 255, 255, .6) 0, transparent 70%) repeat-x,
      linear-gradient(180deg, rgba(255, 255, 255, .75), rgba(255, 255, 255, 0));
      opacity: .55;
      z-index: 1;
    }

    /* ---------- PANELS (estilo Apple) ---------- */
    .panels {
      display: grid;
      grid-template-columns:1fr;
      gap: 16px;
      margin: 16px;
    }

    .panel {
      border-radius: 18px;
      overflow: hidden;
    }

    .panel .panel-inner {
      padding: min(8vw, 80px) 24px;
      max-width: 1100px;
      margin: 0 auto;
    }

    .panel.dark {
      background: #0b1220;
      color: #dbeafe;
    }

    .panel.light {
      background: #f8fafc;
      color: #0f172a;
      border: 1px solid #e5e7eb;
    }

    .panel h2 {
      font-size: clamp(1.8rem, 3.2vw, 2.4rem);
      margin: 0 0 .5rem;
      font-weight: 900;
    }

    .panel p {
      margin: 0 0 1rem;
      opacity: .9;
    }

    .link {
      color: #60a5fa;
      font-weight: 700;
      text-decoration: none;
    }

    .link:hover {
      text-decoration: underline;
    }

    /* ---------- METRICS ---------- */
    .metrics {
      display: grid;
      grid-template-columns:repeat(4, 1fr);
      gap: 16px;
      margin: 16px;
    }

    .metric {
      background: #fff;
      border: 1px solid #e5e7eb;
      border-radius: 14px;
      padding: 1.25rem;
      text-align: center;
      box-shadow: 0 10px 18px rgba(2, 6, 23, .06);
    }

    .num {
      font-size: clamp(1.6rem, 3vw, 2.2rem);
      font-weight: 900;
      color: #0f172a;
    }

    .label {
      color: #475569;
    }

    /* ---------- THREE FRAME ---------- */
    .three-wrap {
      padding: 8px 16px 24px;
    }

    .frame{
      border-radius:22px;
      border:1px solid #dbeafe;
      background: linear-gradient(180deg,#ffffffcc,#f6fbffcc);
      backdrop-filter: blur(6px);
      box-shadow: 0 18px 40px rgba(2, 6, 23, .14);
      overflow: hidden;
    }

    .three-iframe {
      width: 100%;
      height: 70vh;
      display: block;
      border: 0;
      background: radial-gradient(1200px 700px at 100% 0, #dbeafe 0%, #bfdbfe 48%, #93c5fd 70%);
    }

    /* ---------- TEAM ---------- */
    .team {
      padding: 8px 16px 32px;
      text-align: center;
    }

    .team h2 {
      font-size: clamp(1.8rem, 3.2vw, 2.2rem);
      margin: .5rem 0 0;
      font-weight: 900;
      color: #0f172a;
    }

    .team-sub {
      color: #64748b;
      margin: .25rem 0 1.25rem;
    }

    .team-grid {
      display: grid;
      grid-template-columns:repeat(5, 1fr);
      gap: 16px;
      max-width: 1200px;
      margin: 0 auto;
    }

    .member {
      background: #fff;
      border: 1px solid #e5e7eb;
      border-radius: 14px;
      padding: 1rem;
      box-shadow: 0 10px 18px rgba(2, 6, 23, .06);
    }

    .avatar {
      width: 100%;
      padding-top: 100%;
      border-radius: 12px;
      background-size: cover;
      background-position: center;
      background-image: var(--ph, linear-gradient(180deg, #f1f5f9, #e2e8f0));
    }

    .member h3 {
      margin: .6rem 0 .2rem;
      color: #0f172a;
      font-weight: 800;
      font-size: 1.05rem;
    }

    .role {
      margin: 0;
      color: #64748b;
    }

    .links {
      margin-top: .5rem;
      display: flex;
      gap: 12px;
      justify-content: center;
    }

    .links a {
      color: #1d4ed8;
      text-decoration: none;
      font-weight: 700;
    }

    .links a:hover {
      text-decoration: underline;
    }

    /* ---------- CTA ---------- */
    .cta {
      display: grid;
      place-items: center;
      padding: 8px 16px 32px;
    }

    .cta-card {
      text-align: center;
      background: #0b1220;
      color: #dbeafe;
      border-radius: 18px;
      padding: 2.2rem 1.4rem;
      width: min(1100px, 95vw);
      box-shadow: 0 18px 40px rgba(2, 6, 23, .28);
    }

    .cta-card h2 {
      margin: 0 0 .4rem;
      font-size: clamp(1.6rem, 3vw, 2.1rem);
      font-weight: 900;
    }

    .cta-card p {
      margin: 0 0 1rem;
      opacity: .9;
    }

    .cta .btn {
      background: #38bdf8;
      color: #0b1220;
    }

    .cta .btn:hover {
      background: #22d3ee;
    }

    .section-title{
      margin: 0 0 .25rem 0;
      font-size: clamp(1.4rem, 2.8vw, 1.9rem);
      font-weight: 900;
      letter-spacing: .2px;
      color: #0f172a;
      text-align: center;
    }
    .section-sub{
      margin: 0 0 .8rem 0;
      text-align: center;
      color: #64748b;
    }

    /* ---------- MISC ---------- */
    @keyframes fadeIn {
      from {
        opacity: 0;
        transform: translateY(6px)
      }
      to {
        opacity: 1;
        transform: none
      }
    }

    @media (max-width: 1100px) {
      .team-grid {
        grid-template-columns: repeat(3, 1fr);
      }
    }

    @media (max-width: 700px) {
      .metrics {
        grid-template-columns: 1fr 1fr;
      }
      .team-grid {
        grid-template-columns: repeat(2, 1fr);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .glass {
        animation: none !important;
      }
      .btn, .tile, .member {
        transition: none !important;
      }
    }
  `]
})
export class HomeComponent {
  placeholder = 'assets/avatar-placeholder.png';

  members: Member[] = [
    {name: 'Diogo', role: 'Project Leader • Backend', avatar: 'assets/team/diogo.jpg', linkedin: '', github: ''},
    {name: 'Daniel', role: 'Integration • UX', avatar: 'assets/team/daniel.jpg', linkedin: '', github: ''},
    {name: 'Rui', role: 'Frontend • DevOps', avatar: 'assets/team/rui.jpg', linkedin: '', github: ''},
    {name: 'Paulo', role: '3D Visualization • Data', avatar: 'assets/team/paulo.jpg', linkedin: '', github: ''},
    {name: 'Tomás', role: 'QA • Documentation', avatar: 'assets/team/tomas.jpg', linkedin: '', github: ''},
  ];
}
