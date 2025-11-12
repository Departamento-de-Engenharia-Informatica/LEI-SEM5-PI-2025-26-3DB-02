import { Injectable } from '@angular/core';
import {
  HttpEvent, HttpHandler, HttpInterceptor, HttpRequest
} from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';

@Injectable()
export class DevAuthHeaderInterceptor implements HttpInterceptor {
  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    if (!environment.devHeaderAuth) {
      return next.handle(req);
    }

    const authHeader = req.headers.get('Authorization') || '';
    if (authHeader.startsWith('Bearer ')) {
      return next.handle(req);
    }

    const isAbsolute = /^https?:\/\//i.test(req.url);
    const isSameOrigin = !isAbsolute && req.url.startsWith('/');
    const hitsBackend =
      (isAbsolute && req.url.startsWith(environment.apiBaseUrl)) ||
      (isSameOrigin && window.location.origin.startsWith(environment.apiBaseUrl));

    if (hitsBackend) {
      const email = localStorage.getItem('devEmail') || '';
      if (email) {
        const cloned = req.clone({ setHeaders: { Authorization: email } });
        return next.handle(cloned);
      }
    }

    return next.handle(req);
  }
}
