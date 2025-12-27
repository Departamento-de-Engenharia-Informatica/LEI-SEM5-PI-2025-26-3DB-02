import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ComplementaryTaskFilters, IComplementaryTaskDTO } from '../models/complementary-tasks.dto';
import { environment } from '../../../../environments/environment';

/**
 * Service responsible for managing and retrieving Complementary Tasks.
 * This service communicates with the OEM API to handle non-cargo vessel support activities.
 */
@Injectable({ providedIn: 'root' })
export class ComplementaryTasksService {
  /** Injected HttpClient to perform asynchronous API requests. */
  private http = inject(HttpClient);

  /** Base URL for the complementary tasks endpoint. */
  private apiUrl = `${environment.oemApiBaseUrl}/api/oem/complementary-tasks`;

  /**
   * Retrieves a list of complementary tasks based on optional filtering criteria.
   * * @param filters - An object containing filtering parameters:
   * @param filters.vveId - (Optional) The Vessel Visit Execution identifier.
   * @param filters.status - (Optional) Current status of the task (e.g., 'ongoing', 'completed').
   * @param filters.vesselName - (Optional) The name of the vessel associated with the task.
   * * @returns An Observable emitting an array of {@link IComplementaryTaskDTO} objects.
   */
  listTasks(filters: ComplementaryTaskFilters): Observable<IComplementaryTaskDTO[]> {
    let params = new HttpParams();

    // Conditionally append query parameters if they are provided
    if (filters.vveId) params = params.set('vveId', filters.vveId);
    if (filters.status) params = params.set('status', filters.status);
    if (filters.vesselName) params = params.set('vesselName', filters.vesselName);

    return this.http.get<IComplementaryTaskDTO[]>(this.apiUrl, { params });
  }

  /**
   * Sends a request to create a new complementary task.
   * @param taskData - The task data matching the OpenAPI schema.
   * @returns An Observable of the created task DTO.
   */
  createTask(taskData: any): Observable<IComplementaryTaskDTO> {
    return this.http.post<IComplementaryTaskDTO>(this.apiUrl, taskData);
  }

  /**
   * Updates an existing complementary task via PATCH.
   * @param taskData - Partial or full task data including the mandatory ID.
   */
  updateTask(taskData: Partial<IComplementaryTaskDTO>): Observable<IComplementaryTaskDTO> {
    return this.http.patch<IComplementaryTaskDTO>(this.apiUrl, taskData);
  }
}
