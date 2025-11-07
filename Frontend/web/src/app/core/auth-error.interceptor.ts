import { Injectable } from '@angular/core';
import {
  HttpInterceptor, HttpRequest, HttpHandler, HttpEvent, HttpErrorResponse
} from '@angular/common/http';
import { AuthService } from '@auth0/auth0-angular';
import { catchError } from 'rxjs/operators';
import { EMPTY, Observable, throwError } from 'rxjs';
import { AccountStatusService } from './account-status.service';

@Injectable()
export class AuthErrorInterceptor implements HttpInterceptor {
  constructor(
    private auth: AuthService,
    private account: AccountStatusService
  ) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    return next.handle(req).pipe(
      catchError((err: HttpErrorResponse) => {
        if (err.status === 401) {
          this.auth.loginWithRedirect();
          return EMPTY;
        }

        if (err.status === 403) {
          const title  = (err.error?.title || '').toString();
          const detail = (err.error?.detail || '').toString();

          if (title.toLowerCase() === 'inactive') {
            this.account.markInactive(detail);

            const message = 'Your account is inactive. Contact system administration.'
              + (detail ? `\nReason: ${detail}` : '');

            alert(message);
            return EMPTY;
          }

          alert(detail || 'You do not have permission to perform this action.');
          return EMPTY;
        }

        return throwError(() => err);
      })
    );
  }
}
