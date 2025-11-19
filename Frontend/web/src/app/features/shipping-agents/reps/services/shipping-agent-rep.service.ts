import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CreateShippingAgentRepDto } from '../models/shipping-agent-rep.dto';

@Injectable({ providedIn: 'root' })
export class ShippingAgentRepService {

  private http = inject(HttpClient);
  private base = '/api/ShippingAgentRep';

  getAll(): Observable<any[]> {
    return this.http.get<any[]>(this.base);
  }

  getByCitizenId(id: string): Observable<any> {
    return this.http.get<any>(`${this.base}/${encodeURIComponent(id)}`);
  }

  getByOrg(orgId: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/by-org/${encodeURIComponent(orgId)}`);
  }

  getByName(name: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/by-name/${encodeURIComponent(name)}`);
  }

  create(dto: CreateShippingAgentRepDto): Observable<any> {
    return this.http.post<any>(this.base, dto);
  }

  update(id: string, body: any): Observable<any> {
    return this.http.put<any>(`${this.base}/${encodeURIComponent(id)}`, body);
  }

  delete(id: string): Observable<any> {
    return this.http.delete<any>(`${this.base}/${encodeURIComponent(id)}`);
  }
}
