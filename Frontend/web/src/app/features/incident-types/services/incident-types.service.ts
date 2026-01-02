import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { CreateIncidentTypeRequest, IncidentTypeDto } from '../models/incident-type.dto';
import { IncidentTypesSearchQuery } from '../models/incident-types-search.dto';

@Injectable({ providedIn: 'root' })
export class IncidentTypesService {
  private http = inject(HttpClient);
  private base = `${environment.oemApiBaseUrl}/api/oem/incident-types`;

  create(dto: CreateIncidentTypeRequest): Observable<IncidentTypeDto> {
    return this.http.post<IncidentTypeDto>(this.base, dto);
  }

  list(query?: IncidentTypesSearchQuery): Observable<IncidentTypeDto[] | { message: string }> {
    let params = new HttpParams();
    if (query?.id) params = params.set('id', query.id);
    if (query?.name) params = params.set('name', query.name);
    if (query?.severity) params = params.set('severity', query.severity);

    return this.http.get<IncidentTypeDto[] | { message: string }>(this.base, { params });
  }

  update(id: string, dto: IncidentTypeDto): Observable<IncidentTypeDto> {
    return this.http.put<IncidentTypeDto>(`${this.base}/${encodeURIComponent(id)}`, dto);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${encodeURIComponent(id)}`);
  }
}
