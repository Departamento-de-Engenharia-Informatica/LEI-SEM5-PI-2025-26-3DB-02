import {bootstrapApplication} from '@angular/platform-browser';

import {AppComponent} from './app/app.component';
import {AuthBootstrapService} from './app/core/auth-bootstrap.service';
import {appConfig} from './app/app.config';

bootstrapApplication(AppComponent, appConfig)
  .then(ref => {
    ref.injector.get(AuthBootstrapService).init();
  }).catch(console.error);
