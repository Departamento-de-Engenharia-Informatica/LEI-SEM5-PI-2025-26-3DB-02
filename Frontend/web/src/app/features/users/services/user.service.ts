import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import {
  CreateUserDto,
  UserDto,
  ReplaceRolesDto,
  SingleRoleDto,
} from '../models/user.dto';

@Injectable({ providedIn: 'root' })
export class UserService {
  private http = inject(HttpClient);
  private base = '/api/User'; // mantém consistente com o backend (UserController)

  /** GET: api/User */
  listAll(): Observable<UserDto[]> {
    return this.http.get<UserDto[]>(this.base);
  }

  /** GET: api/User/{id} */
  getById(id: string): Observable<UserDto> {
    return this.http.get<UserDto>(`${this.base}/${encodeURIComponent(id)}`);
  }

  /** POST: api/User */
  create(dto: CreateUserDto): Observable<UserDto> {
    return this.http.post<UserDto>(this.base, dto);
  }

  /** PATCH: api/User/{id}/activate */
  activate(id: string): Observable<UserDto> {
    return this.http.patch<UserDto>(`${this.base}/${encodeURIComponent(id)}/activate`, {});
  }

  /** PATCH: api/User/{id}/deactivate (reason opcional) */
  deactivate(id: string, reason?: string): Observable<UserDto> {
    const body = reason ? { reason } : {};
    return this.http.patch<UserDto>(`${this.base}/${encodeURIComponent(id)}/deactivate`, body);
  }

  /** PUT: api/User/{id}/roles — replace total das roles */
  replaceRoles(id: string, roles: string[]): Observable<UserDto> {
    const body: ReplaceRolesDto = { roles };
    return this.http.put<UserDto>(`${this.base}/${encodeURIComponent(id)}/roles`, body);
  }

  /** POST: api/User/{id}/roles — add single role */
  addRole(id: string, role: string): Observable<UserDto> {
    const body: SingleRoleDto = { role };
    return this.http.post<UserDto>(`${this.base}/${encodeURIComponent(id)}/roles`, body);
  }

  /** DELETE: api/User/{id}/roles/{role} — remove single role */
  removeRole(id: string, role: string): Observable<UserDto> {
    return this.http.delete<UserDto>(
      `${this.base}/${encodeURIComponent(id)}/roles/${encodeURIComponent(role)}`
    );
  }

  /** POST: api/User/request-rectification */
  sendRectificationRequest(data: any): Observable<any> {
    return this.http.post(`${this.base}/request-rectification`, data);
  }

  /** POST: api/User/request-deletion */
  sendDeletionRequest(data: { userId: string | undefined }): Observable<any> {
    return this.http.post(`${this.base}/request-deletion`, data);
  }
}
