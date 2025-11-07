import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AsyncPipe, NgIf } from '@angular/common';
import { AuthService } from '@auth0/auth0-angular';
import { HasAnyRoleDirective } from '../shared/has-any-role.directive';
import { AccountStatusService } from '../core/account-status.service';

@Component({
  standalone: true,
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, HasAnyRoleDirective, AsyncPipe, NgIf],
  template: `
    <header class="topbar">
      <div class="brand">APBA • Port Management</div>

      <ng-container *ngIf="(account.state$ | async) as st">
        <ng-container *ngIf="!st.inactive; else inactiveMsg">
          <nav class="menu">
            <a routerLink="/app" routerLinkActive="active" [routerLinkActiveOptions]="{exact:true}">Home</a>
            <a routerLink="/app/vessels"         *appHasAnyRole="['PortAuthorityOfficer']" routerLinkActive="active">Vessels</a>
            <a routerLink="/app/vessel-types"    *appHasAnyRole="['PortAuthorityOfficer']" routerLinkActive="active">Vessel Types</a>
            <a routerLink="/app/docks"           *appHasAnyRole="['PortAuthorityOfficer']" routerLinkActive="active">Docks</a>
            <a routerLink="/app/storage-areas"   *appHasAnyRole="['PortAuthorityOfficer']" routerLinkActive="active">Storage Areas</a>
            <a routerLink="/app/resources"       *appHasAnyRole="['LogisticsOperator']"    routerLinkActive="active">Resources</a>
            <a routerLink="/app/operational-staff" *appHasAnyRole="['LogisticsOperator','Administrator']" routerLinkActive="active">Staff</a>
            <a routerLink="/app/qualifications"    *appHasAnyRole="['LogisticsOperator','Administrator']" routerLinkActive="active">Qualifications</a>
            <a routerLink="/app/shipping-agents/orgs" *appHasAnyRole="['PortAuthorityOfficer']" routerLinkActive="active">Agents Orgs</a>
            <a routerLink="/app/shipping-agents/reps" *appHasAnyRole="['PortAuthorityOfficer']" routerLinkActive="active">Agents Reps</a>
            <a routerLink="/app/vessel-visits"   *appHasAnyRole="['PortAuthorityOfficer','ShippingAgentRepresentative']" routerLinkActive="active">Vessel Visits</a>
            <a routerLink="/app/users"   *appHasAnyRole="['Administrator']" routerLinkActive="active">Users</a>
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

      <button class="logout" (click)="logout()">Logout</button>
    </header>

    <main class="content">
      <router-outlet></router-outlet>
    </main>
  `,
  styles: [`
    .topbar{display:flex;align-items:center;gap:16px;background:#111;color:#fff;padding:16px;border-radius:8px;margin:16px}
    .brand{font-weight:800;font-size:22px;margin-right:auto}
    .menu{display:flex;flex-wrap:wrap;gap:12px}
    .menu a{color:#fff;text-decoration:none;opacity:.8}
    .menu a.active,.menu a:hover{opacity:1;text-decoration:underline}
    .logout{margin-left:12px}
    .content{padding:16px}
    .inactive-banner { background:#fee2e2; color:#991b1b; padding:.75rem 1rem; border-radius:.5rem }
    .inactive-banner .reason { opacity:.9 }
  `]
})
export class ShellComponent {
  constructor(
    private auth: AuthService,
    public account: AccountStatusService
  ) {}

  logout() {
    this.auth.logout({ logoutParams: { returnTo: window.location.origin } });
    this.account.reset();
  }
}
