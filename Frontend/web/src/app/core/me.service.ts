import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { shareReplay, tap } from 'rxjs/operators';
import { Observable, BehaviorSubject } from 'rxjs';

export interface MeDto { email: string | null; roles: string[]; active: boolean; }

@Injectable({ providedIn: 'root' })
export class MeService {

  private cache$?: Observable<MeDto>;
  private userSubject = new BehaviorSubject<MeDto | null>(null);
  user$ = this.userSubject.asObservable();

  constructor(private http: HttpClient) {}

  getMe(): Observable<MeDto> {
    if (!this.cache$) {
      this.cache$ = this.http.get<MeDto>('/api/auth/me').pipe(
        tap(user => this.userSubject.next(user)),
        shareReplay(1)
      );
    }
    return this.cache$;
  }

  getMeProfile(): Observable<any> {
    return this.http.get<any>('/api/auth/me-profile');
  }

  invalidate() {
    this.cache$ = undefined;
    this.userSubject.next(null);
  }
}
