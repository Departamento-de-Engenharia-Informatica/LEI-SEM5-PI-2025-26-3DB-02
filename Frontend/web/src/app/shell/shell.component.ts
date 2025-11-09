import {Component, ElementRef, ViewChild} from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AsyncPipe, NgIf } from '@angular/common';
import { AuthService } from '@auth0/auth0-angular';
import { HasAnyRoleDirective } from '../shared/has-any-role.directive';
import { AccountStatusService } from '../core/account-status.service';
import { environment } from '../../environments/environment';

@Component({
  standalone: true,
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, HasAnyRoleDirective, AsyncPipe, NgIf],
  template: `
    <header class="topbar">
      <div class="brand">APBA • Port Management</div>

      <ng-container *ngIf="(account.state$ | async) as st">
        <ng-container *ngIf="!st.inactive; else inactiveMsg">
          <nav class="menu" #menu (mouseleave)="resetIndicator()">
            <span class="menu-indicator" #indicator></span>

            <a routerLink="/app" routerLinkActive="active" [routerLinkActiveOptions]="{exact:true}"
               (mouseenter)="moveIndicator($event)">Home</a>

            <a routerLink="/app/vessels" *appHasAnyRole="['PortAuthorityOfficer']" routerLinkActive="active"
               (mouseenter)="moveIndicator($event)">Vessels</a>

            <a routerLink="/app/vessel-types" *appHasAnyRole="['PortAuthorityOfficer']" routerLinkActive="active"
               (mouseenter)="moveIndicator($event)">Vessel Types</a>

            <a routerLink="/app/docks" *appHasAnyRole="['PortAuthorityOfficer']" routerLinkActive="active"
               (mouseenter)="moveIndicator($event)">Docks</a>

            <a routerLink="/app/storage-areas" *appHasAnyRole="['PortAuthorityOfficer']" routerLinkActive="active"
               (mouseenter)="moveIndicator($event)">Storage Areas</a>

            <a routerLink="/app/resources" *appHasAnyRole="['LogisticsOperator']" routerLinkActive="active"
               (mouseenter)="moveIndicator($event)">Resources</a>

            <a routerLink="/app/operational-staff" *appHasAnyRole="['LogisticsOperator','Administrator']" routerLinkActive="active"
               (mouseenter)="moveIndicator($event)">Staffs</a>

            <a routerLink="/app/qualifications" *appHasAnyRole="['LogisticsOperator','Administrator']" routerLinkActive="active"
               (mouseenter)="moveIndicator($event)">Qualifications</a>

            <a routerLink="/app/shipping-agents/orgs" *appHasAnyRole="['PortAuthorityOfficer']" routerLinkActive="active"
               (mouseenter)="moveIndicator($event)">Agents Orgs</a>

            <a routerLink="/app/shipping-agents/reps" *appHasAnyRole="['PortAuthorityOfficer']" routerLinkActive="active"
               (mouseenter)="moveIndicator($event)">Agents Reps</a>

            <a routerLink="/app/vessel-visits" *appHasAnyRole="['PortAuthorityOfficer','ShippingAgentRepresentative']" routerLinkActive="active"
               (mouseenter)="moveIndicator($event)">Vessel Visits</a>

            <a routerLink="/app/users" *appHasAnyRole="['Administrator']" routerLinkActive="active"
               (mouseenter)="moveIndicator($event)">Users</a>
          </nav>
        </ng-container>

        <ng-template #inactiveMsg>
          <div class="inactive-banner" role="alert" aria-live="polite">
            Your account is inactive. Contact system administration.
            <ng-container *ngIf="st.reason">
              <br />
              <small class="reason">Reason: {{ st.reason }}</small>
            </ng-container>
          </div>
        </ng-template>
      </ng-container>

      <button class="logout-btn" (click)="logout()">
        <span class="arrow"></span>
        <span>Logout</span>
      </button>
    </header>

    <main class="content">
      <router-outlet></router-outlet>
    </main>
  `,
  styles: [`
    .topbar{
      position: fixed; left:0; right:0; top:0; z-index:1000;
      display:flex; align-items:center; gap:16px;
      background:#0b1220; color:#fff; padding:16px 20px;
      box-shadow: 0 6px 18px rgba(2,6,23,.25);
      border-radius:0;
      transition: transform .25s ease, box-shadow .25s ease, background .25s ease;
    }
    .topbar:hover{
      transform: translateY(-2px);
      box-shadow: 0 12px 28px rgba(2,6,23,.35);
      background:#0c1426;
    }

    .content{ padding: 88px 16px 16px; }

    .brand{ font-weight:800; font-size:22px; margin-right:auto }

    .menu{
      position: relative;
      display:flex; flex-wrap:wrap; gap:12px;
    }

    .menu a{
      position: relative;
      padding: 6px 10px;
      color:#fff; text-decoration:none; opacity:.85;
      transform: translateY(0) scale(1);
      transition: transform .18s ease, opacity .18s ease;
    }

    .menu a:hover{
      opacity:1;
      transform: translateY(-2px) scale(1.03);
    }

    .menu a.active{
      opacity:1;
    }

    .menu a::after{
      content:"";
      position:absolute; left:10px; right:10px; bottom:-4px; height:2px;
      background:#38bdf8; opacity:0; transform: scaleX(.2);
      transition: transform .2s ease, opacity .2s ease;
    }
    .menu a:hover::after, .menu a.active::after{
      opacity:1; transform: scaleX(1);
    }

    .menu-indicator{
      position:absolute; bottom:-6px; left:0; height:4px;
      width:80px; border-radius:999px;
      background: linear-gradient(90deg, #60a5fa, #a78bfa);
      box-shadow: 0 6px 14px rgba(99,102,241,.35);
      transform: translateX(0);
      transition: transform .22s ease, width .22s ease, opacity .22s ease;
      opacity:0;
    }

    .logout-btn {
      background: linear-gradient(135deg, #1d4ed8, #3b82f6); /* Gradiente azul */
      color: white;
      font-size: 16px;
      font-weight: bold;
      border: none;
      padding: 12px 24px;
      border-radius: 50px;
      display: inline-flex;
      align-items: center;
      cursor: pointer;
      transition: transform 0.3s ease, background-color 0.3s ease;
      position: relative;
    }

    .logout-btn .arrow {
      width: 15px;
      height: 15px;
      border-left: 3px solid white;
      border-bottom: 3px solid white;
      transform: rotate(45deg);
      margin-right: 10px;
      transition: transform 0.3s ease;
    }

    .logout-btn:hover {
      background: linear-gradient(135deg, #2563eb, #1d4ed8);
      transform: scale(1.05);
    }

    .logout-btn:hover .arrow {
      transform: rotate(225deg);
    }

    .logout-btn:focus {
      outline: none;
      box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.3);
    }

    .logout-btn span {
      transition: transform 0.3s ease;
    }

    .logout-btn:hover span {
      transform: translateX(10px);
    }

    .logout-btn {
      position: relative;
      padding: 12px 24px;
    }

    .inactive-banner{ background:#fee2e2; color:#991b1b; padding:.75rem 1rem; border-radius:.5rem }
    .inactive-banner .reason{ opacity:.9 }

    @media (prefers-reduced-motion: reduce){
      .topbar{ transition:none }
    }
  `]
})

export class ShellComponent {
  @ViewChild('menu', { static: true }) menuRef!: ElementRef<HTMLElement>;
  @ViewChild('indicator', { static: true }) indicatorRef!: ElementRef<HTMLSpanElement>;

  constructor(
    private auth: AuthService,
    public  account: AccountStatusService
  ) {}

  private setIndicator(target: HTMLElement | null) {
    const menu = this.menuRef.nativeElement;
    const ind  = this.indicatorRef.nativeElement;

    if (!target) {
      ind.style.opacity = '0';
      return;
    }

    const menuRect = menu.getBoundingClientRect();
    const rect = target.getBoundingClientRect();
    const left = rect.left - menuRect.left;
    const width = rect.width;

    ind.style.opacity = '1';
    ind.style.transform = `translateX(${left}px)`;
    ind.style.width = `${width}px`;
  }

  moveIndicator(ev: MouseEvent) {
    this.setIndicator(ev.currentTarget as HTMLElement);
  }

  resetIndicator() {
    this.setIndicator(null);
  }

  logout() {
    this.account.reset();
    this.auth.logout({
      logoutParams: {
        clientId: environment.auth0.clientId,
        returnTo: window.location.origin
      },
      openUrl: (url: string) => window.location.assign(url)
    });
  }
}
