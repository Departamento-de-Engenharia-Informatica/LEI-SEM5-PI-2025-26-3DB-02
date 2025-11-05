import { Injectable, inject } from '@angular/core';
import {HttpClient, HttpParams} from '@angular/common/http';
import { QualificationDto, CreatingQualificationDto } from '../models/qualification.dto';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class QualificationService {
  private http = inject(HttpClient);
  private base = '/api/qualification';

  // GET: api/Qualification
  listAll(): Observable<QualificationDto[]> {
    return this.http.get<QualificationDto[]>(this.base);
  }

  // GET: api/Qualification/{id}
  getById(id: string): Observable<QualificationDto> {
    return this.http.get<QualificationDto>(`${this.base}/${encodeURIComponent(id)}`);
  }

  // GET: api/Qualification/by-description
  getByDescription(description: string): Observable<QualificationDto> {
    const params = new HttpParams().set('description', description);
    return this.http.get<QualificationDto>(`${this.base}/by-description`, { params });
  }

  // POST /api/qualifications
  create(dto: CreatingQualificationDto): Observable<QualificationDto> {
    return this.http.post<QualificationDto>(this.base, dto);
  }

  // PUT /api/qualifications/{id}
  update(id: string, dto: QualificationDto): Observable<QualificationDto> {
    // backend UpdateAsync exige id + description; enviamos o DTO completo
    return this.http.put<QualificationDto>(`${this.base}/${id}`, dto);
  }

  // DELETE /api/qualifications/{id} (se tiveres o endpoint DeleteIfUnused)
  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
