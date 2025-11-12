import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';
import {CreatingOperationalStaffDto, OperationalStaffDto, Recurrence, AvailabilityType} from '../models/operational-staff.dto';


@Injectable({ providedIn: 'root' })
export class OperationalStaffService {
  private http = inject(HttpClient);
  private base = '/api/OperationalStaff';

  // ---------- NORMALIZAÇÃO (para ler sempre o mesmo shape na UI) ----------
  private normId(id: any): string {
    if (id == null) return '';
    if (typeof id === 'string') return id;
    return (
      id.entityID ??
      id.value ??
      id.asString ??
      Object.values(id).find(v => typeof v === 'string') ??
      ''
    );
  }

  private normAvailability(a: any): AvailabilityType {
    if (typeof a === 'string') return a as AvailabilityType;
    if (a === 0) return 'Active';
    if (a === 1) return 'Unavailable';
    return 'OutOfService';
  }

  private normRecurrence(r: any): Recurrence {
    if (typeof r === 'string') return r as Recurrence;
    return r === 1 ? 'Weekly' : 'None';
  }

  private normShift(sh: any) {
    return {
      start: sh.start ?? sh.shiftStart ?? sh.ShiftStart ?? null,
      end:   sh.end   ?? sh.shiftEnd   ?? sh.ShiftEnd   ?? null,
      until: sh.until ?? null,
      recurrence: this.normRecurrence(sh.recurrence),
    };
  }

  private normUnavailability(w: any) {
    const kindIndexToText = ['Maintenance','ContractLimit','Leave','Training','Other'] as const;
    const kind =
      typeof w.kind === 'number' ? (kindIndexToText[w.kind] ?? `${w.kind}`) : (w.kind ?? '');
    return {
      start: w.start ?? w.Start ?? null,
      end:   w.end   ?? w.End   ?? null,
      reason: w.reason ?? w.Reason ?? '',
      kind,
    };
  }

  private mapStaff(x: any): OperationalStaffDto {
    return {
      id: this.normId(x.id),
      firstName: x.firstName ?? x.name?.firstName ?? '',
      lastName:  x.lastName  ?? x.name?.lastName  ?? '',
      email: x.email?.address ?? x.email ?? '',
      phoneNumber: x.phoneNumber?.number ?? x.phoneNumber ?? x.phone ?? '',
      active: !!(x.active ?? x.isActive),
      availability: this.normAvailability(x.availability),

      qualifications: (x.qualifications ?? []).map((q: any) => ({
        id: this.normId(q.id ?? q),
        description: q.description ?? '',
      })),

      shifts: (x.shifts ?? []).map((s: any) => this.normShift(s)),

      unavailabilityWindows: (x.unavailabilityWindows ?? []).map((w: any) =>
        this.normUnavailability(w)
      ),
    };
  }

  // ---------------------------- READS ----------------------------
  /** GET: /api/OperationalStaff */
  list(): Observable<OperationalStaffDto[]> {
    return this.http
      .get<any[]>(this.base)
      .pipe(map(arr => arr.map(x => this.mapStaff(x))));
  }

  /** GET: /api/OperationalStaff/{id} */
  getById(id: string): Observable<OperationalStaffDto> {
    return this.http.get<any>(`${this.base}/${encodeURIComponent(id)}`).pipe(map(x => this.mapStaff(x)));
  }

  /**
   * GET: /api/OperationalStaff?name=&active=&qualificationId=
   * fallback para /search se a primeira rota não existir (404)
   */
  search(opts: { name?: string; active?: boolean; qualificationId?: string }): Observable<OperationalStaffDto[]> {
    let params = new HttpParams();
    if (opts.name) params = params.set('name', opts.name);
    if (typeof opts.active === 'boolean') params = params.set('active', String(opts.active));
    if (opts.qualificationId) params = params.set('qualificationId', opts.qualificationId);

    return this.http.get<any[]>(this.base, { params }).pipe(
      map(arr => arr.map(x => this.mapStaff(x))),
      catchError(err => {
        if (err?.status === 404) {
          return this.http
            .get<any[]>(`${this.base}/search`, { params })
            .pipe(map(arr => arr.map(x => this.mapStaff(x))));
        }
        return throwError(() => err);
      })
    );
  }

  // --------------------------- COMMANDS ---------------------------
  /** POST create */
  create(body: CreatingOperationalStaffDto) {
    return this.http.post<OperationalStaffDto>(this.base, body);
  }

  // (Opcional) alias para compatibilidade com código antigo:
  add(body: CreatingOperationalStaffDto) {
    return this.create(body);
  }

  /** PATCH contact (email/phone) */
  updateContact(id: string, dto: { email?: string; phoneNumber?: string }): Observable<OperationalStaffDto> {
    return this.http
      .patch<any>(`${this.base}/${encodeURIComponent(id)}/contact`, dto)
      .pipe(map(x => this.mapStaff(x)));
  }

  /** POST activate/deactivate */
  activate(id: string): Observable<OperationalStaffDto> {
    return this.http
      .post<any>(`${this.base}/${encodeURIComponent(id)}/activate`, null)
      .pipe(map(x => this.mapStaff(x)));
  }

  deactivate(id: string): Observable<OperationalStaffDto> {
    return this.http
      .post<any>(`${this.base}/${encodeURIComponent(id)}/deactivate`, null)
      .pipe(map(x => this.mapStaff(x)));
  }

  /** PATCH availability */
  setAvailability(id: string, dto: {
    availability: AvailabilityType;
    window?: { start: string; end: string; reason: string; kind: string } | null;
  }): Observable<OperationalStaffDto> {
    return this.http
      .patch<any>(`${this.base}/${encodeURIComponent(id)}/availability`, dto)
      .pipe(map(x => this.mapStaff(x)));
  }

  /** POST add qualification */
  addQualification(id: string, qualId: string): Observable<OperationalStaffDto> {
    return this.http
      .post<any>(`${this.base}/${encodeURIComponent(id)}/qualifications/${encodeURIComponent(qualId)}`, null)
      .pipe(map(x => this.mapStaff(x)));
  }

  /** DELETE remove qualification */
  removeQualification(id: string, qualId: string): Observable<OperationalStaffDto> {
    return this.http
      .delete<any>(`${this.base}/${encodeURIComponent(id)}/qualifications/${encodeURIComponent(qualId)}`)
      .pipe(map(x => this.mapStaff(x)));
  }


  /** POST: api/OperationalStaff/{id}/shifts → body = shift info */
  addShift(id: string, shift: any): Observable<any> {
    return this.http.post<any>(`${this.base}/${encodeURIComponent(id)}/shifts`, shift);
  }

  /**
   * DELETE: api/OperationalStaff/{id}/shifts → body = shift info
   * Usamos .request porque HttpClient.delete NÃO suporta body direto
   */
  removeShift(id: string, shift: any): Observable<any> {
    return this.http.request<any>('DELETE', `${this.base}/${encodeURIComponent(id)}/shifts`, {
      body: shift
    });
  }
}
