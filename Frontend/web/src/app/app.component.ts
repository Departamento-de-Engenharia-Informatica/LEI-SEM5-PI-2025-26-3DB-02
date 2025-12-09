import { Component } from '@angular/core';
import {RouterLink, RouterLinkActive, RouterOutlet} from '@angular/router';
import { environment } from '../environments/environment';
import {HttpClient} from '@angular/common/http';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent {
  title = 'APBA SmartPort';
  constructor(private http: HttpClient) {}

  openDocument(docType: 'privacy' | 'consent') {
    const url = this.buildUrl(docType);

    this.http.get(url, { responseType: 'blob' }).subscribe({
      next: (blob) => {
        const fileURL = URL.createObjectURL(blob);
        window.open(fileURL, '_blank');
      },
      error: (err) => {
        if (err.status === 404) {
          alert('⚠️ Notice: There is no version available for this document yet.');
        } else {
          console.error(err);
          alert('An error occurred while trying to open the document.');
        }
      }
    });
  }

  private buildUrl(docType: string): string {
    let base = environment.apiBaseUrl;
    if (base.endsWith('/')) base = base.slice(0, -1);

    if (base.endsWith('/api')) {
      return `${base}/Document/${docType}`;
    } else {
      return `${base}/api/Document/${docType}`;
    }
  }
}
