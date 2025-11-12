import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { shareReplay } from 'rxjs/operators';
import { Observable } from 'rxjs';

export interface MeDto { email: string | null; roles: string[]; active: boolean; }

@Injectable({ providedIn: 'root' })
export class MeService {
  private cache$?: Observable<MeDto>;
  constructor(private http: HttpClient) {}
  getMe(): Observable<MeDto> {
    if (!this.cache$) this.cache$ = this.http.get<MeDto>('/api/auth/me').pipe(shareReplay(1));
    return this.cache$;
  }
  invalidate() { this.cache$ = undefined; }
}
