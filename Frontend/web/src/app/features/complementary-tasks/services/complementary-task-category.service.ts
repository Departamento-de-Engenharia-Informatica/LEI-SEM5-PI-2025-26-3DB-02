import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { IComplementaryTaskCategoryDTO } from '../models/complementary-tasks.dto';

/**
 * Service responsible for managing Complementary Task Categories.
 * Mirrors the backend Complementary Task Categories API.
 */
@Injectable({ providedIn: 'root' })
export class ComplementaryTaskCategoryService {
  /** Injected HttpClient */
  private http = inject(HttpClient);

  /** Base URL for complementary task categories */
  private apiUrl = `${environment.oemApiBaseUrl}/api/oem/complementary-tasks-categories`;

  /**
   * Create a new complementary task category.
   */
  create(
    category: IComplementaryTaskCategoryDTO
  ): Observable<IComplementaryTaskCategoryDTO> {
    return this.http.post<IComplementaryTaskCategoryDTO>(this.apiUrl, category);
  }

  /**
   * Retrieve all complementary task categories.
   */
  getAll(): Observable<IComplementaryTaskCategoryDTO[]> {
    return this.http.get<IComplementaryTaskCategoryDTO[]>(this.apiUrl);
  }

  /**
   * Retrieve a complementary task category by its code.
   */
  getByCode(code: string): Observable<IComplementaryTaskCategoryDTO> {
    return this.http.get<IComplementaryTaskCategoryDTO>(
      `${this.apiUrl}/${code}`
    );
  }

  /**
   * Update an existing complementary task category.
   */
  update(
    code: string,
    category: Partial<IComplementaryTaskCategoryDTO>
  ): Observable<IComplementaryTaskCategoryDTO> {
    return this.http.put<IComplementaryTaskCategoryDTO>(
      `${this.apiUrl}/${code}`,
      category
    );
  }

  /**
   * Delete a complementary task category by code.
   */
  delete(code: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${code}`);
  }
}
