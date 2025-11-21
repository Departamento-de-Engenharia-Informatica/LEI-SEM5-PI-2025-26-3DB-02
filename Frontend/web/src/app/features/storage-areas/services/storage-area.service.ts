import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { StorageAreaDto, CreatingStorageAreaDto } from '../models/storage-area.dto';  // Adjust path accordingly

@Injectable({
  providedIn: 'root',
})
export class StorageAreaService {
  private http = inject(HttpClient);
  private base = '/api/StorageArea'; // API endpoint for StorageArea CRUD operations

  // GET: api/StorageArea
  getAll(): Observable<StorageAreaDto[]> {
    return this.http.get<StorageAreaDto[]>(this.base);
  }

  // GET: api/StorageArea/{id}
  getById(id: string): Observable<StorageAreaDto> {
    return this.http.get<StorageAreaDto>(`${this.base}/${id}`);
  }

  // POST: api/StorageArea
  create(body: CreatingStorageAreaDto): Observable<StorageAreaDto> {
    return this.http.post<StorageAreaDto>(this.base, body);
  }

  // PUT: api/StorageArea/{id}
  update(id: string, body: StorageAreaDto): Observable<StorageAreaDto> {
    return this.http.put<StorageAreaDto>(`${this.base}/${id}`, body);
  }

  // DELETE: api/StorageArea/{id}
  delete(id: string): Observable<StorageAreaDto> {
    return this.http.delete<StorageAreaDto>(`${this.base}/${id}`);
  }
}
