import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';
import {
  CargoManifestDto,
  ContainerDto,
  CreatingVesselVisitDto, CrewInformationDto,
  SearchingVesselVisitDto,
  Status,
  UpdatingVesselVisitDto,
  VesselVisitDto
} from '../models/vessel-visit.dto';


@Injectable({ providedIn: 'root' })
export class VesselVisitService {
  private http = inject(HttpClient);
  private base = '/api/VesselVisit';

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

  private normName(name: any): { firstName: string; lastName: string; entityID: string } {
    return {
      firstName: name.firstName ?? '',
      lastName: name.lastName ?? '',
      entityID: name.entityID ?? ''
    };
  }

  private normStatus(a: any): Status {
    if (typeof a === 'string') return a as Status;
    if (a == 0) return 'InProgress';
    if (a == 1) return 'Submitted';
    if (a == 2) return 'Approved';
    if (a == 3) return 'Rejected';
    return 'Cancelled';
  }

  private normCrewInfo(crewInfo: any): CrewInformationDto | null {
    if (!crewInfo) return null;

    return {
      captainName: crewInfo.captainName ?? '',
      crewMembersNumber: crewInfo.crewMembersNumber ?? 0,
      crewMembers: (crewInfo.crewMembers ?? []).map((cm: any) => ({
        citizenId: cm.citizenId ?? '',
        name: this.normName(cm.name),
        nationality: cm.nationality ?? ''
      })),
      securityOfficers: (crewInfo.securityOfficers ?? []).map((so: any) => this.normName(so))
    };
  }

  private normManifests(manifests: any): CargoManifestDto[] {
    return (manifests ?? []).map((manifest: any) => ({
      id: manifest.id ?? '',
      description: manifest.description ?? '',
      cargoType: manifest.cargoType ?? 'General', // Assume 'General' como fallback
      containers: (manifest.containers ?? []).map((container: any) => {
        const space = container.spaceStruct ?? container.space ?? {};
        return {
          id: container.id ?? '',
          description: container.description ?? null,
          spaceStruct: {
            row: space.row ?? 0,
            bay: space.bay ?? 0,
            tier: space.tier ?? 0
          }
        };
      })
    }));
  }


  private normVesselVisit(v: any): VesselVisitDto {
    const rawDock = v.dockId ?? v.assignedDockId ?? null;

    const dockEntityId =
      rawDock == null
        ? ''
        : typeof rawDock === 'string'
          ? rawDock
          : (rawDock.entityID ?? rawDock.id ?? this.normId(rawDock));

    return {
      id: this.normId(v.id),
      eta: v.eta ?? '',
      etd: v.etd ?? '',
      status: this.normStatus(v.status),
      dockId: { entityID: dockEntityId },
      representativeId: v.representativeId ?? '',
      vesselId: v.vesselId ?? 0,
      justification: v.justification ?? null,
      crewInfo: this.normCrewInfo(v.crewInfo),
      manifests: this.normManifests(v.manifests),
    };
  }

  // ---------------------------- READS ----------------------------


  // GET: /api/VesselVisit
  getAll(): Observable<VesselVisitDto[]> {
    return this.http.get<any[]>(this.base).pipe(
      map(arr => arr.map(x => this.normVesselVisit(x)))
    );
  }

  // GET: /api/VesselVisit/{id}
  getById(id: string): Observable<VesselVisitDto> {
    return this.http.get<any>(`${this.base}/${encodeURIComponent(id)}`).pipe(
      map(x => this.normVesselVisit(x))
    );
  }

  // 🔹 NOVO: listar todos os manifests existentes (templates) a partir dos vessel visits
  listManifestTemplates(): Observable<CargoManifestDto[]> {
    return this.http.get<any[]>(this.base).pipe(
      map(arr => {
        const byId = new Map<string, CargoManifestDto>();

        for (const raw of arr) {
          const manifests = this.normManifests(raw.manifests);
          for (const m of manifests) {
            if (!m.id) continue;
            if (!byId.has(m.id)) {
              byId.set(m.id, m);
            }
          }
        }

        return Array.from(byId.values());
      })
    );
  }

  // 🔹 NOVO: listar todos os containers existentes (templates) a partir de todos os manifests
  listContainerTemplates(): Observable<ContainerDto[]> {
    return this.http.get<any[]>(this.base).pipe(
      map(arr => {
        const byId = new Map<string, ContainerDto>();

        for (const raw of arr) {
          const manifests = this.normManifests(raw.manifests);
          for (const m of manifests) {
            for (const c of m.containers ?? []) {
              if (!c.id) continue;
              if (!byId.has(c.id)) {
                byId.set(c.id, c);
              }
            }
          }
        }

        return Array.from(byId.values());
      })
    );
  }

  // GET: /api/VesselVisit/search
  search(opts: SearchingVesselVisitDto): Observable<VesselVisitDto[]> {
    let params = new HttpParams().set('callerRepId', opts.callerRepId);
    if (opts.vesselImo != null) params = params.set('vesselImo', String(opts.vesselImo));
    if (opts.status) params = params.set('status', opts.status);
    if (opts.representativeId) params = params.set('representativeId', opts.representativeId);
    if (opts.fromEtaUtc) params = params.set('fromEtaUtc', opts.fromEtaUtc);
    if (opts.toEtaUtc) params = params.set('toEtaUtc', opts.toEtaUtc);
    if (opts.fromEtdUtc) params = params.set('fromEtdUtc', opts.fromEtdUtc);
    if (opts.toEtdUtc) params = params.set('toEtdUtc', opts.toEtdUtc);

    return this.http.get<any[]>(`${this.base}/search`, { params }).pipe(
      map(arr => arr.map(x => this.normVesselVisit(x))),
      catchError(err => {
        return throwError(() => err);  // Retorna erro se não for possível buscar as visitas
      })
    );
  }

  // ---------------------------- COMMANDS ----------------------------

  // POST: /api/VesselVisit
  create(body: CreatingVesselVisitDto): Observable<VesselVisitDto> {
    return this.http.post<VesselVisitDto>(this.base, body).pipe(
      map(x => this.normVesselVisit(x))
    );
  }

  // PUT: api/VesselVisit/{id}  (partial while IN_PROGRESS)
  editInProgress(id: string, patch: UpdatingVesselVisitDto): Observable<VesselVisitDto> {
    return this.http.put<VesselVisitDto>(`${this.base}/${encodeURIComponent(id)}`, patch).pipe(
      map(x => this.normVesselVisit(x))
    );
  }


  // PUT: api/VesselVisit/{id}/submit
  submit(id: string): Observable<VesselVisitDto> {
    return this.http.put<VesselVisitDto>(`${this.base}/${encodeURIComponent(id)}/submit`, {}).pipe(
      map(x => this.normVesselVisit(x))
    );
  }

  // PUT: api/VesselVisit/{id}/approve/{dockId}
  approve(id: string, dockId: string, officerId: string): Observable<VesselVisitDto> {
    // OfficerId tem de ir na query string (obrigatório no backend)
    let params = new HttpParams();
    if (officerId) {
      params = params.set('OfficerId', officerId);   // <- nome esperado pelo backend
    }

    return this.http
      .put<VesselVisitDto>(
        `${this.base}/${encodeURIComponent(id)}/approve/${encodeURIComponent(dockId)}`,
        {},
        { params }
      )
      .pipe(map(x => this.normVesselVisit(x)));
  }


  // PUT: api/VesselVisit/{id}/reject
  reject(id: string, justification: string, officerId: string): Observable<VesselVisitDto> {

    let params = new HttpParams();
    if (officerId) {
      params = params.set('OfficerId', officerId); // backend exige este nome
    }

    return this.http.put<VesselVisitDto>(
      `${this.base}/${encodeURIComponent(id)}/reject`,
      JSON.stringify(justification),
      {
        headers: { 'Content-Type': 'application/json' },
        params
      }
    ).pipe(
      map(x => this.normVesselVisit(x))
    );
  }

  // PUT: api/VesselVisit/{id}/cancel
  cancel(id: string, reason?: string | null): Observable<VesselVisitDto> {
    const body = reason ?? null;
    return this.http.put<VesselVisitDto>(
      `${this.base}/${encodeURIComponent(id)}/cancel`,
      body === null ? null : JSON.stringify(body),
      { headers: { 'Content-Type': 'application/json' } }
    ).pipe(
      map(x => this.normVesselVisit(x))
    );
  }

  // DELETE: api/VesselVisit/{id}
  delete(id: string): Observable<any> {
    return this.http.delete<any>(`${this.base}/${encodeURIComponent(id)}`).pipe(
      map(response => response), // Aqui podemos transformar ou manipular o retorno, se necessário
      catchError(err => {
        return throwError(() => err);  // Em caso de erro, a função lança o erro para ser tratado no componente
      })
    );
  }
}
