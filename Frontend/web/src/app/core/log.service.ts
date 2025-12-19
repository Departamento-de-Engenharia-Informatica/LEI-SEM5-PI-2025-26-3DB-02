import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

interface AccessLogRequest {
  targetUrl: string;
  result: 'Granted' | 'Denied'  | 'Login'  | 'Logout' ;
  reason: string;
}

interface RebalanceLogRequest {
  visitId: string;
  vesselImo: string;
  originalDock: string;
  updatedDock: string;
  reason: string;
}

@Injectable({ providedIn: 'root' })
export class LogService {
  constructor(private http: HttpClient) {}

  logAccessAttempt(targetUrl: string, result: 'Granted' | 'Denied'  | 'Login'  | 'Logout' , reason: string): Observable<any> {
    const logPayload: AccessLogRequest = {
      targetUrl: targetUrl,
      result: result,
      reason: reason
    };

    return this.http.post('/api/logs/access-attempt', logPayload);
  }

  logRebalance(data: RebalanceLogRequest): Observable<any> {
    return this.http.post('/api/logs/rebalance-action', data);
  }
}
