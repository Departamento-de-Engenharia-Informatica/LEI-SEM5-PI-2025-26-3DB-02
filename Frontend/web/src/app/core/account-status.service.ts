import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface AccountStatus {
  inactive: boolean;
  reason?: string;
  checked: boolean;
}

@Injectable({ providedIn: 'root' })
export class AccountStatusService {
  private _state = new BehaviorSubject<AccountStatus>({ inactive: false, checked: false });
  readonly state$ = this._state.asObservable();

  markInactive(reason?: string) {
    this._state.next({ inactive: true, reason, checked: true });
  }

  markActive() {
    this._state.next({ inactive: false, reason: undefined, checked: true });
  }

  reset() {
    this._state.next({ inactive: false, reason: undefined, checked: false });
  }

  get snapshot(): AccountStatus {
    return this._state.value;
  }
}
