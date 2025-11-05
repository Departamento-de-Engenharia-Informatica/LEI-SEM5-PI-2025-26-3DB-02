import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import {catchError, Observable, throwError} from 'rxjs';
import { OperationalStaffDto } from '../models/operational-staff.dto';

@Injectable({ providedIn: 'root' })
export class OperationalStaffService {
  private http = inject(HttpClient);
  private base = '/api/OperationalStaff';

  /** GET: api/OperationalStaff */
  list(): Observable<OperationalStaffDto[]> {
    return this.http.get<OperationalStaffDto[]>(this.base);
  }

  /** GET: api/OperationalStaff/{id} */
  getById(id: string): Observable<OperationalStaffDto> {
    return this.http.get<OperationalStaffDto>(`${this.base}/${encodeURIComponent(id)}`);
  }

  /**
   * GET: api/OperationalStaff/search?name=&active=&qualificationId=
   * `active` é opcional; se não enviares, a API não filtra por isso.
   */
  /**
   * Pesquisa com fallback:
   * 1) tenta GET /api/OperationalStaff?name=&active=&qualificationId=
   * 2) se 404, tenta GET /api/OperationalStaff/search?...
   */
  search(opts: { name?: string; active?: boolean; qualificationId?: string }): Observable<OperationalStaffDto[]> {
    let params = new HttpParams();
    if (opts.name) params = params.set('name', opts.name);
    if (typeof opts.active === 'boolean') params = params.set('active', String(opts.active));
    if (opts.qualificationId) params = params.set('qualificationId', opts.qualificationId);

    return this.http.get<OperationalStaffDto[]>(this.base, { params }).pipe(
      catchError(err => {
        // se não existir a rota base com filtros, tenta /search
        if (err?.status === 404) {
          return this.http.get<OperationalStaffDto[]>(`${this.base}/search`, { params });
        }
        return throwError(() => err);
      })
    );
  }
}
