import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class SharedFilesService {

  private http = inject(HttpClient);
  private base = '/api/SharedFiles';

  list(): Observable<string[]> {
    return this.http.get<string[]>(this.base);
  }

  download(fileName: string): Observable<Blob> {
    return this.http.get(`${this.base}/${encodeURIComponent(fileName)}`, {
      responseType: 'blob'
    });
  }

  upload(file: File): Observable<any> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post(`${this.base}/upload`, form);
  }

  delete(fileName: string): Observable<any> {
    return this.http.delete(`${this.base}/${encodeURIComponent(fileName)}`);
  }
}
