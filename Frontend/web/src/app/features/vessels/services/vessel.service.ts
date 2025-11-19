import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { VesselDto, VesselTypeDto } from '../models/vessel.dto';

@Injectable({ providedIn: 'root' })
export class VesselService {
  private http = inject(HttpClient);
  private base = '/api/Vessel';  // Adjust this to match your API endpoint

  // GET: api/Vessel
  getAll(): Observable<VesselDto[]> {
    return this.http.get<VesselDto[]>(this.base);
  }

  // GET: api/Vessel/{imoCode}
  getById(imoCode: number): Observable<VesselDto> {
    return this.http.get<VesselDto>(`${this.base}/${imoCode}`);
  }

  // GET: api/Vessel/name/{name}
  getByName(name: string): Observable<VesselDto> {
    const encodedName = encodeURIComponent(name);  // Encode the name to handle spaces and special characters
    return this.http.get<VesselDto>(`${this.base}/name/${encodedName}`);
  }

  // GET: api/Vessel/operator/{operatorName}
  getByOperator(operatorName: string): Observable<VesselDto> {
    const encodedOperatorName = encodeURIComponent(operatorName);  // Encode the operator name
    return this.http.get<VesselDto>(`${this.base}/operator/${encodedOperatorName}`);
  }

  // GET: api/Vessel/vesselType/{typeId}
  getByVesselType(vesselType: VesselTypeDto): Observable<VesselDto[]> {
    const typeId = vesselType.id; // Pass the whole NameDto object if needed
    return this.http.get<VesselDto[]>(`${this.base}/vesselType/${encodeURIComponent(typeId.firstName)}%20${encodeURIComponent(typeId.lastName)}`);
  }

  // GET: api/Vessel/{imoCode}/owner
  getOwner(imoCode: number): Observable<any> {
    return this.http.get<any>(`${this.base}/${imoCode}/owner`);
  }

  // POST: api/Vessel
  create(body: VesselDto): Observable<VesselDto> {
    return this.http.post<VesselDto>(this.base, body);
  }

  // PUT: api/Vessel/{imoCode}
  update(dto: VesselDto): Observable<VesselDto> {
    return this.http.put<VesselDto>(`${this.base}/${dto.id.number}`, dto);
  }

  // DELETE: api/Vessel/{imoCode}
  delete(imoCode: number): Observable<VesselDto> {
    return this.http.delete<VesselDto>(`${this.base}/${imoCode}`);
  }
}
