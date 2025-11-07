import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface AccountStatus {
  inactive: boolean;
  reason?: string;
}

@Injectable({ providedIn: 'root' })
export class AccountStatusService {
  private _state = new BehaviorSubject<AccountStatus>({ inactive: false });
  readonly state$ = this._state.asObservable();

  markInactive(reason?: string) {
    this._state.next({ inactive: true, reason });
  }

  reset() {
    this._state.next({ inactive: false, reason: undefined });
  }

  get snapshot() {
    return this._state.value;
  }
}
