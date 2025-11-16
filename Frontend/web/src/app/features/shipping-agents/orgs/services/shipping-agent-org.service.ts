import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ShippingAgentOrgDto, CreatingShippingAgentOrgDto } from '../models/shipping-agent-org.dto';

@Injectable({
  providedIn: 'root'
})
export class ShippingAgentOrgService {
  private http = inject(HttpClient);
  private base = '/api/ShippingAgentOrg';

  // GET ALL
  getAll(): Observable<ShippingAgentOrgDto[]> {
    return this.http.get<ShippingAgentOrgDto[]>(this.base);
  }

  // GET BY TAX NUMBER (single object)
  getByTaxNumber(tax: string): Observable<ShippingAgentOrgDto> {
    return this.http.get<ShippingAgentOrgDto>(`${this.base}/${encodeURIComponent(tax)}`);
  }

  // GET BY NAME (single object)
  getByName(name: string): Observable<ShippingAgentOrgDto> {
    return this.http.get<ShippingAgentOrgDto>(`${this.base}/by-name/${encodeURIComponent(name)}`);
  }

  // CREATE
  create(body: CreatingShippingAgentOrgDto): Observable<ShippingAgentOrgDto> {
    return this.http.post<ShippingAgentOrgDto>(this.base, body);
  }

  // UPDATE
  update(dto: ShippingAgentOrgDto): Observable<ShippingAgentOrgDto> {
    return this.http.put<ShippingAgentOrgDto>(
      `${this.base}/${encodeURIComponent(dto.taxNumber.entityID)}`,
      dto
    );
  }

  // DELETE
  delete(tax: string): Observable<ShippingAgentOrgDto> {
    return this.http.delete<ShippingAgentOrgDto>(`${this.base}/${encodeURIComponent(tax)}`);
  }
}
