import { Injectable } from '@angular/core';
import { BehaviorSubject, map, Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class RoleService {
  private readonly _roles = new BehaviorSubject<Set<string>>(new Set());

  roles$ = this._roles.asObservable();

  setRoles(roles: string[] | null | undefined) {
    const s = new Set((roles ?? []).map(r => r.trim()).filter(Boolean));
    this._roles.next(s);
  }

  has(role: string): boolean {
    return this._roles.value.has(role);
  }

  hasAny(...roles: string[]): boolean {
    const set = this._roles.value;
    return roles.some(r => set.has(r));
  }

  has$(role: string): Observable<boolean> {
    return this.roles$.pipe(map(set => set.has(role)));
  }

  hasAny$(...roles: string[]): Observable<boolean> {
    return this.roles$.pipe(map(set => roles.some(r => set.has(r))));
  }
}
