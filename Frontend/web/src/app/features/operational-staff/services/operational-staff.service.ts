import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { OperationalStaffDto } from '../models/operational-staff.dto';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class OperationalStaffService {
  private http = inject(HttpClient);
  private base = '/api/operational-staff'; // ajusta se o teu endpoint for diferente

  list(params?: { q?: string; status?: 'available' | 'unavailable' }): Observable<OperationalStaffDto[]> {
    return this.http.get<OperationalStaffDto[]>(this.base, { params: params as any });
  }

  get(id: string): Observable<OperationalStaffDto> {
    return this.http.get<OperationalStaffDto>(`${this.base}/${id}`);
  }

  create(dto: OperationalStaffDto): Observable<OperationalStaffDto> {
    return this.http.post<OperationalStaffDto>(this.base, dto);
  }

  update(id: string, dto: Partial<OperationalStaffDto>): Observable<OperationalStaffDto> {
    return this.http.put<OperationalStaffDto>(`${this.base}/${id}`, dto);
  }

  deactivate(id: string): Observable<void> {
    return this.http.post<void>(`${this.base}/${id}/deactivate`, {});
  }

  reactivate(id: string): Observable<void> {
    return this.http.post<void>(`${this.base}/${id}/reactivate`, {});
  }
}
