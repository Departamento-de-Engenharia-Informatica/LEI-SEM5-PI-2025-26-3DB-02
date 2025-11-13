import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { DockDto, CreatingDockDto } from '../models/dock.dto';

@Injectable({
  providedIn: 'root'
})
export class DockService {
  private http = inject(HttpClient);
  private base = '/api/dock';

  // GET: api/Dock
  listAll(): Observable<DockDto[]> {
    return this.http.get<DockDto[]>(this.base);
  }

  // GET: api/Dock/{id}
  getById(id: string): Observable<DockDto> {
    return this.http.get<DockDto>(`${this.base}/${encodeURIComponent(id)}`);
  }

  // GET: api/Dock/by-name/{name}
  getByName(name: string): Observable<DockDto[]> {
    const params = new HttpParams().set('name', name);
    return this.http.get<DockDto[]>(`${this.base}/by-name/${encodeURIComponent(name)}`, { params });
  }

  // POST: api/Dock
  create(dto: CreatingDockDto): Observable<DockDto> {
    return this.http.post<DockDto>(this.base, dto);
  }

  // PUT: api/Dock/{id}
  update(id: string, dto: DockDto): Observable<DockDto> {
    return this.http.put<DockDto>(`${this.base}/${id}`, dto);
  }

  // DELETE: api/Dock/{id}
  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  // GET: api/Dock/by-vesselType/{vesselTypeName}
  getByVesselType(name: string): Observable<DockDto[]> {
    const params = new HttpParams().set('vesselTypeName', name);
    return this.http.get<DockDto[]>(`${this.base}/by-vesselType/${encodeURIComponent(name)}`, { params });
  }

  // GET: api/Dock/by-location
  getByLocation(terminal: string, berth: string): Observable<DockDto[]> {
    const params = new HttpParams().set('terminal', terminal).set('berth', berth);
    return this.http.get<DockDto[]>(`${this.base}/by-location`, { params });
  }
}
