import { Component } from '@angular/core';
import {RouterLink, RouterLinkActive, RouterOutlet} from '@angular/router';
import { environment } from '../environments/environment';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent {
  title = 'APBA SmartPort';

  getDocumentUrl(docType: 'privacy' | 'consent'): string {
    let base = environment.apiBaseUrl;

    if (base.endsWith('/')) {
      base = base.slice(0, -1);
    }

    if (base.endsWith('/api')) {
      return `${base}/Document/${docType}`;
    } else {
      return `${base}/api/Document/${docType}`;
    }
  }
}
