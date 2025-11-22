import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ShippingAgentRepDto, CreateShippingAgentRepDto } from '../models/shipping-agent-rep.dto';

@Injectable({ providedIn: 'root' })
export class ShippingAgentRepService {
  private http = inject(HttpClient);
  private base = '/api/ShippingAgentRep';

  getAll(): Observable<ShippingAgentRepDto[]> {
    return this.http.get<ShippingAgentRepDto[]>(this.base);
  }

  getByCitizenId(id: string): Observable<ShippingAgentRepDto> {
    return this.http.get<ShippingAgentRepDto>(`${this.base}/${encodeURIComponent(id)}`);
  }

  getByOrg(orgId: string): Observable<ShippingAgentRepDto[]> {
    return this.http.get<ShippingAgentRepDto[]>(`${this.base}/by-org/${encodeURIComponent(orgId)}`);
  }

  getByName(name: string): Observable<ShippingAgentRepDto[]> {
    return this.http.get<ShippingAgentRepDto[]>(`${this.base}/by-name/${encodeURIComponent(name)}`);
  }

  create(dto: CreateShippingAgentRepDto): Observable<ShippingAgentRepDto> {
    return this.http.post<ShippingAgentRepDto>(this.base, dto);
  }

  update(id: string, dto: ShippingAgentRepDto): Observable<ShippingAgentRepDto> {
    return this.http.put<ShippingAgentRepDto>(`${this.base}/${encodeURIComponent(id)}`, dto);
  }

  delete(id: string): Observable<ShippingAgentRepDto> {
    return this.http.delete<ShippingAgentRepDto>(`${this.base}/${encodeURIComponent(id)}`);
  }
}
