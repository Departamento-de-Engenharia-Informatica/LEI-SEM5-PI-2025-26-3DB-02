import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {VesselTypeDto, CreatingVesselTypeDto, flattenName,} from '../models/vessel-type.dto';

@Injectable({ providedIn: 'root' })
export class VesselTypeService {
  private http = inject(HttpClient);
  private base = '/api/VesselType';

  // GET: api/VesselType
  getAll(): Observable<VesselTypeDto[]> {
    return this.http.get<VesselTypeDto[]>(this.base);
  }

  // GET: api/VesselType/{id}
  getById(id: string): Observable<VesselTypeDto> {
    return this.http.get<VesselTypeDto>(`${this.base}/${encodeURIComponent(id)}`);
  }

  // GET: api/VesselType/by-description
  getByDescription(description: string): Observable<VesselTypeDto> {
    const q = new URLSearchParams({ description }).toString();
    return this.http.get<VesselTypeDto>(`${this.base}/by-description?${q}`);
  }

  // POST: api/VesselType
  create(body: CreatingVesselTypeDto) {
    return this.http.post<VesselTypeDto>(this.base, body);
  }

  // PUT: api/VesselType/{id}
  update(dto: VesselTypeDto): Observable<VesselTypeDto> {
    const idForUrl = flattenName(dto.id); // ex: "NewPanamax Neo"
    return this.http.put<VesselTypeDto>(`${this.base}/${encodeURIComponent(idForUrl)}`, dto);
  }

  // DELETE: api/VesselType/{id}
  delete(id: string): Observable<VesselTypeDto> {
    return this.http.delete<VesselTypeDto>(`${this.base}/${encodeURIComponent(id)}`);
  }
}
