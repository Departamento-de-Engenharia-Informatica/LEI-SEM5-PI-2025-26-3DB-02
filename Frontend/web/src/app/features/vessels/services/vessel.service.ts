import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { VesselDto } from '../models/vessel.dto';

@Injectable({ providedIn: 'root' })
export class VesselService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/vessels';

  list(): Observable<VesselDto[]> {
    return this.http.get<VesselDto[]>(this.baseUrl);
  }

  get(id: string): Observable<VesselDto> {
    return this.http.get<VesselDto>(`${this.baseUrl}/${id}`);
  }

  create(dto: Partial<VesselDto>): Observable<VesselDto> {
    return this.http.post<VesselDto>(this.baseUrl, dto);
  }

  update(id: string, dto: Partial<VesselDto>): Observable<VesselDto> {
    return this.http.put<VesselDto>(`${this.baseUrl}/${id}`, dto);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
