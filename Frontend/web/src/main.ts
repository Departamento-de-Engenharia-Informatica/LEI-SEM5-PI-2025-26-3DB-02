import {bootstrapApplication} from '@angular/platform-browser';
import {provideRouter} from '@angular/router';
import {provideHttpClient, withInterceptorsFromDi} from '@angular/common/http';
import {importProvidersFrom} from '@angular/core';
import {HTTP_INTERCEPTORS} from '@angular/common/http';
import {AuthModule, AuthHttpInterceptor} from '@auth0/auth0-angular';

import {AppComponent} from './app/app.component';
import {routes} from './app/app.routes';
import {environment} from './environments/environment';
import {AuthBootstrapService} from './app/core/auth-bootstrap.service';
import {AuthErrorInterceptor} from './app/core/auth-error.interceptor';

bootstrapApplication(AppComponent, {
  providers: [
    provideRouter(routes),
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
          allowedList: [`${environment.apiBaseUrl}/*`, { uri: '/api/*' }]
        },
        cacheLocation: 'localstorage',
        useRefreshTokens: true
      })
    ),
    {provide: HTTP_INTERCEPTORS, useClass: AuthHttpInterceptor, multi: true},
    { provide: HTTP_INTERCEPTORS, useClass: AuthErrorInterceptor, multi: true },
  ]
}).then(ref => {
  ref.injector.get(AuthBootstrapService).init();
}).catch(console.error);
