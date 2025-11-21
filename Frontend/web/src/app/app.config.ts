import {ApplicationConfig, importProvidersFrom, provideZoneChangeDetection} from '@angular/core';
import { provideRouter } from '@angular/router';
import {
  HTTP_INTERCEPTORS,
  provideHttpClient,
  withFetch,
  withInterceptors,
  withInterceptorsFromDi
} from '@angular/common/http';
import { routes } from './app.routes';
import {authDevInterceptor} from './core/auth-dev.interceptor';
import {AuthHttpInterceptor, AuthModule} from '@auth0/auth0-angular';
import {environment} from '../environments/environment';
import {AuthErrorInterceptor} from './core/auth-error.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideHttpClient(withFetch()),
    provideHttpClient(withInterceptors([authDevInterceptor])),
    provideHttpClient(withInterceptorsFromDi()),
    importProvidersFrom(AuthModule.forRoot({
        domain: environment.auth0.domain,
        clientId: environment.auth0.clientId,
        authorizationParams: {
          audience: environment.auth0.audience,
          redirect_uri: environment.auth0.redirectUri,
          scope: 'openid profile email api.read api.write offline_access'
        },
        httpInterceptor: {
          allowedList: [`${environment.apiBaseUrl}/*`, `${environment.planningApiBaseUrl}/*`, { uri: '/api/*' }]
        },
        cacheLocation: 'memory',
        useRefreshTokens: true
      })
    ),
    {provide: HTTP_INTERCEPTORS, useClass: AuthHttpInterceptor, multi: true},
    {provide: HTTP_INTERCEPTORS, useClass: AuthErrorInterceptor, multi: true},
  ]
};
