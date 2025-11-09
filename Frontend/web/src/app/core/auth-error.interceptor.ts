import { Injectable } from '@angular/core';
import { HttpInterceptor, HttpRequest, HttpHandler, HttpEvent, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AccountStatusService } from './account-status.service';

@Injectable()
export class AuthErrorInterceptor implements HttpInterceptor {
  constructor(private account: AccountStatusService) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    return next.handle(req).pipe(
      catchError((err: HttpErrorResponse) => {
        if (err.status === 401) {
          return throwError(() => err);
        }

        if (err.status === 403) {
          const title  = (err.error?.title || '').toString().toLowerCase();
          const detail = (err.error?.detail || '').toString();

          if (title === 'inactive') {
            this.account.markInactive(detail);
            return throwError(() => err);
          }

          return throwError(() => err);
        }

        return throwError(() => err);
      })
    );
  }
}
