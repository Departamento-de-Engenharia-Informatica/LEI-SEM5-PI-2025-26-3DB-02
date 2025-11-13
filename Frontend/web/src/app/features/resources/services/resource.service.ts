import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';
import { ResourceDTO, CreatingResourceDTO, AvailabilityType } from '../models/resource.dto';

@Injectable({ providedIn: 'root' })
export class ResourceService {
  private http = inject(HttpClient);
  private base = '/api/Resource';

  // ---------- NORMALIZAÇÃO (para ler sempre o mesmo shape na UI) ----------
  private normId(id: any): string {
    if (id == null) return '';
    if (typeof id === 'string') return id;
    return (
      id.entityID ??
      id.value ??
      id.asString ??
      Object.values(id).find((v) => typeof v === 'string') ??
      ''
    );
  }

  private normAvailability(a: any): AvailabilityType {
    if (typeof a === 'string') {
      const availability = a.toUpperCase() as AvailabilityType;
      if (['ACTIVE', 'INACTIVE', 'MAINTENANCE'].includes(availability)) {
        return availability;
      }
    }

    if (a === 0) return 'ACTIVE';
    if (a === 1) return 'INACTIVE';
    if (a === 2) return 'MAINTENANCE';

    return 'INACTIVE';
  }

  private normCapacity(c: any) {
    return {
      containersPerHour: c.containersPerHour ?? null,
      containersPerTrip: c.containersPerTrip ?? null,
      avgSpeedKmPerHour: c.avgSpeedKmPerHour ?? null,
    };
  }

  private mapResource(x: any): ResourceDTO {
    return {
      id: this.normId(x.id),
      name: x.name ?? '',
      active: !!(x.active ?? x.isActive),
      availabilityType: this.normAvailability(x.availabilityType),
      resourceType: x.resourceType ?? '',
      setupTime: x.setupTime ?? x.setupMinutes ?? undefined,
      capacity: {
        containersPerHour: x.containersPerHour ?? null,
        containersPerTrip: x.containersPerTrip ?? null,
        avgSpeedKmPerHour: x.avgSpeedKmPerHour ?? null,
      },
      unavailabilityWindow: x.unavailabilityWindow ?? undefined,
      qualifications: (x.qualifications ?? []).map((q: any) => ({
        id: this.normId(q.id ?? q),
        description: q.description ?? '',
      })),
      dockId: x.dockId ?? null,  // Certificando que o dockId seja mapeado corretamente
    };
  }

  // ---------------------------- READS ----------------------------

  /** GET: /api/Resources */
  list(): Observable<ResourceDTO[]> {
    return this.http
      .get<any[]>(this.base)
      .pipe(
        map((arr) => arr.map((x) => this.mapResource(x))) // O mapResource já lida com o dockId
      );
  }

  /** GET: /api/Resources/{id} */
  getById(id: string): Observable<ResourceDTO> {
    return this.http
      .get<any>(`${this.base}/${encodeURIComponent(id)}`)
      .pipe(map((x) => this.mapResource(x)));
  }

  /** GET: /api/Resources?name=&active=&qualificationId= */
  search(
    opts: { name?: string; active?: boolean; qualificationId?: string }
  ): Observable<ResourceDTO[]> {
    let params = new HttpParams();
    if (opts.name) params = params.set('name', opts.name);
    if (typeof opts.active === 'boolean')
      params = params.set('active', String(opts.active));
    if (opts.qualificationId) params = params.set('qualificationId', opts.qualificationId);

    return this.http
      .get<any[]>(this.base, { params })
      .pipe(
        map((arr) => arr.map((x) => this.mapResource(x))),
        catchError((err) => {
          if (err?.status === 404) {
            return this.http
              .get<any[]>(`${this.base}/search`, { params })
              .pipe(map((arr) => arr.map((x) => this.mapResource(x))));
          }
          return throwError(() => err);
        })
      );
  }

  // --------------------------- COMMANDS ---------------------------

  /** POST create */
  create(body: CreatingResourceDTO) {
    return this.http.post<ResourceDTO>(this.base, body);
  }

  /** PATCH edit */
  edit(id: string, body: ResourceDTO): Observable<ResourceDTO> {
    return this.http
      .patch<ResourceDTO>(`${this.base}/${encodeURIComponent(id)}`, body)
      .pipe(map((x) => this.mapResource(x)));
  }

  /** DELETE remove resource */
  delete(id: string): Observable<null> {
    return this.http
      .delete<void>(`${this.base}/${encodeURIComponent(id)}`)
      .pipe(map(() => null));  // Retorna null quando o recurso for excluído
  }


  /** PATCH availability */
  setAvailability(
    id: string,
    dto: { availabilityType: AvailabilityType; window?: any }
  ): Observable<ResourceDTO> {
    return this.http
      .patch<any>(`${this.base}/${encodeURIComponent(id)}/availability`, dto)
      .pipe(map((x) => this.mapResource(x)));
  }

  /** POST add qualification */
  addQualification(id: string, qualId: string): Observable<ResourceDTO> {
    return this.http
      .post<any>(`${this.base}/${encodeURIComponent(id)}/qualifications/${encodeURIComponent(qualId)}`, null)
      .pipe(map((x) => this.mapResource(x)));
  }

  /** DELETE remove qualification */
  removeQualification(id: string, qualId: string): Observable<ResourceDTO> {
    return this.http
      .delete<any>(`${this.base}/${encodeURIComponent(id)}/qualifications/${encodeURIComponent(qualId)}`)
      .pipe(map((x) => this.mapResource(x)));
  }

  /** POST add dock */
  addDock(id: string, dockId: string): Observable<ResourceDTO> {
    return this.http
      .post<any>(`${this.base}/${encodeURIComponent(id)}/dock/${encodeURIComponent(dockId)}`, null)
      .pipe(map((x) => this.mapResource(x)));
  }

  /** DELETE remove dock */
  removeDock(id: string): Observable<ResourceDTO> {
    return this.http
      .delete<any>(`${this.base}/${encodeURIComponent(id)}/dock`)
      .pipe(map((x) => this.mapResource(x)));
  }
}
