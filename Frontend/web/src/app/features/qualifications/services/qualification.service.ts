import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { QualificationDto } from '../models/qualification.dto';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class QualificationService {
  private http = inject(HttpClient);
  private base = '/api/qualifications'; // ajusta se necessário

  list(params?: { q?: string }): Observable<QualificationDto[]> {
    return this.http.get<QualificationDto[]>(this.base, { params: params as any });
  }

  get(code: string): Observable<QualificationDto> {
    return this.http.get<QualificationDto>(`${this.base}/${code}`);
  }

  create(dto: QualificationDto): Observable<QualificationDto> {
    return this.http.post<QualificationDto>(this.base, dto);
  }

  update(code: string, dto: Partial<QualificationDto>): Observable<QualificationDto> {
    return this.http.put<QualificationDto>(`${this.base}/${code}`, dto);
  }
}
