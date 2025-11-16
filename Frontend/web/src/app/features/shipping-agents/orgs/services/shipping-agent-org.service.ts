import {inject, Injectable} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {Observable} from 'rxjs';
import {ShippingAgentOrgDto, CreatingShippingAgentOrgDto, flattenName, flattenAddress,flattenTaxNumber} from '../models/shipping-agent-org.dto';

@Injectable({
  providedIn: 'root'
})
export class ShippingAgentOrgService {
  private http = inject(HttpClient);
  private base = '/api/ShippingAgentOrg'

  getAll(): Observable<ShippingAgentOrgDto[]> {
    return this.http.get<ShippingAgentOrgDto[]>(this.base);
  }
  ;

  // GET: api/VesselType/{id}
  getById(id: string): Observable<ShippingAgentOrgDto> {
    return this.http.get<ShippingAgentOrgDto>(`${this.base}/${encodeURIComponent(id)}`);
  }

  create(body: CreatingShippingAgentOrgDto) {
    return this.http.post<ShippingAgentOrgDto>(this.base, body);
  }

  update(dto: ShippingAgentOrgDto): Observable<ShippingAgentOrgDto> {
    const idForUrl =flattenTaxNumber(dto.taxNumber);
    return this.http.put<ShippingAgentOrgDto>(`${this.base}/${encodeURIComponent(idForUrl)}`, dto);
  }

  // DELETE: api/VesselType/{id}
  delete(id: string): Observable<ShippingAgentOrgDto> {
    return this.http.delete<ShippingAgentOrgDto>(`${this.base}/${encodeURIComponent(id)}`);
  }
}

