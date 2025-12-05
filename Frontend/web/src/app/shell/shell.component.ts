import {Component, ElementRef, ViewChild} from '@angular/core';
import {RouterLink, RouterLinkActive, RouterOutlet} from '@angular/router';
import {AsyncPipe, NgIf, NgOptimizedImage} from '@angular/common';
import {AuthService} from '@auth0/auth0-angular';
import {HasAnyRoleDirective} from '../shared/has-any-role.directive';
import {AccountStatusService} from '../core/account-status.service';
import {environment} from '../../environments/environment';
import {LogService} from '../core/log.service';

@Component({
  standalone: true,
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, HasAnyRoleDirective, AsyncPipe, NgIf, NgOptimizedImage],
  templateUrl: './shell.component.html',
  styleUrls: ['./shell.component.scss'],
})

export class ShellComponent {
  @ViewChild('menu', {static: true}) menuRef!: ElementRef<HTMLElement>;
  @ViewChild('indicator', {static: true}) indicatorRef!: ElementRef<HTMLSpanElement>;

  constructor(
    private auth: AuthService,
    public account: AccountStatusService,
    private logService: LogService
  ) {
  }

  private setIndicator(target: HTMLElement | null) {
    const menu = this.menuRef.nativeElement;
    const ind = this.indicatorRef.nativeElement;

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
    this.logService.logAccessAttempt('/app/logout', 'Logout', 'User initiated logout of his account').subscribe({
      next: () => console.log('Logout log sent successfully.'),
      error: err => console.error('Failed to log logout:', err)
    });

    setTimeout(() => {
      this.account.reset();
      this.auth.logout({
        logoutParams: {
          clientId: environment.auth0.clientId,
          returnTo: window.location.origin
        },
        openUrl: (url: string) => window.location.assign(url)
      });
    }, 100);
  }
}
