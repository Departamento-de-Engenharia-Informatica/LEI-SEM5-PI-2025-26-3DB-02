import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { VesselVisitService } from '../services/vessel-visit.service';
import {
  CargoManifestDto,
  CargoType,
  ContainerDto,
  CrewInformationDto,
  VesselVisitDto
} from '../models/vessel-visit.dto';
import { DockService } from '../../docks/services/dock.service';
import { DockDto } from '../../docks/models/dock.dto';

@Component({
  selector: 'app-vessel-visit-edit',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './edit.component.html',
  styleUrls: ['./edit.component.scss']
})
export class VesselVisitEditComponent implements OnInit {
  private fb = inject(FormBuilder);
  private svc = inject(VesselVisitService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private dockSvc = inject(DockService);

  // ID da visita que está a ser editada
  private visitId = '';

  // options for CargoType
  readonly cargoTypes: CargoType[] = [
    'General',
    'Reefer',
    'Hazmat',
    'Oversize',
    'Dangerous'
  ];

  // visitas em progresso para o selector
  visitsInProgress: VesselVisitDto[] = [];
  selectedVisitId = '';

  // templates vindos do backend
  existingManifests: CargoManifestDto[] = [];
  existingContainers: ContainerDto[] = [];

  docks: DockDto[] = [];

  loadingVisit = true;
  loading = false;
  success: string | null = null;
  error: string | null = null;

  // Form (id/dock/rep só display -> disabled)
  form = this.fb.group({
    id: [{ value: '', disabled: true }],
    etaLocal: ['', Validators.required],
    etdLocal: ['', Validators.required],
    dockId: [{ value: '', disabled: true }],
    representativeId: [{ value: '', disabled: true }],

    captainName: [''],
    crewMembers: this.fb.array([] as FormGroup[]),
    securityOfficers: this.fb.array([] as FormGroup[]),

    manifests: this.fb.array([] as FormGroup[]),
  });

  // ----------------- Getters -----------------
  get crewMembers(): FormArray {
    return this.form.get('crewMembers') as FormArray;
  }

  get securityOfficers(): FormArray {
    return this.form.get('securityOfficers') as FormArray;
  }

  get manifests(): FormArray {
    return this.form.get('manifests') as FormArray;
  }

  // ----------------- OnInit -----------------
  ngOnInit(): void {
    // carregar templates de manifests/containers
    this.svc.listManifestTemplates().subscribe({
      next: ms => (this.existingManifests = ms),
      error: () => {}
    });

    this.svc.listContainerTemplates().subscribe({
      next: cs => (this.existingContainers = cs),
      error: () => {}
    });

    this.dockSvc.listAll().subscribe({
      next: ds => this.docks = ds,
      error: () => {}
    });

    // carregar todas as visitas e filtrar as InProgress
    this.svc.getAll().subscribe({
      next: vs => {
        this.visitsInProgress = vs.filter(v => v.status === 'InProgress');

        const routeId = this.route.snapshot.paramMap.get('id');
        if (routeId) {
          this.selectedVisitId = routeId;
          this.loadVisit(routeId);
        } else {
          this.loadingVisit = false;
        }
      },
      error: () => {
        this.error = 'Could not load vessel visits.';
        this.loadingVisit = false;
      }
    });
  }

  // ----------------- Dock helper -----------------
  dockNameFor(id: string | null | undefined): string {
    if (!id) return '';
    const d = this.docks.find(x => x.id === id);
    if (!d) return '';
    return `${d.name.firstName} ${d.name.lastName} — ${d.location.terminalName} / ${d.location.berthCode}`;
  }

  // ----------------- Helpers de grupos -----------------
  private newCrewMember(init?: any): FormGroup {
    return this.fb.group({
      citizenId: [init?.citizenId ?? '', Validators.required],
      firstName: [init?.name?.firstName ?? '', Validators.required],
      lastName: [init?.name?.lastName ?? '', Validators.required],
      nationality: [init?.nationality ?? '', Validators.required],
    });
  }

  private newSecurityOfficer(init?: any): FormGroup {
    return this.fb.group({
      firstName: [init?.firstName ?? '', Validators.required],
      lastName: [init?.lastName ?? '', Validators.required],
    });
  }

  private newContainer(init?: ContainerDto): FormGroup {
    const s = init?.spaceStruct;
    return this.fb.group({
      id: [init?.id ?? '', Validators.required],
      description: [init?.description ?? ''],
      row: [s?.row ?? 0, Validators.required],
      bay: [s?.bay ?? 0, Validators.required],
      tier: [s?.tier ?? 0, Validators.required],
    });
  }

  private newManifest(init?: CargoManifestDto): FormGroup {
    return this.fb.group({
      id: [init?.id ?? '', Validators.required],
      description: [init?.description ?? '', Validators.required],
      cargoType: [init?.cargoType ?? ('General' as CargoType), Validators.required],
      containers: this.fb.array(
        (init?.containers ?? []).map(c => this.newContainer(c))
      ),
    });
  }

  // ----------------- Carregar visita seleccionada -----------------
  private loadVisit(id: string): void {
    if (!id) return;

    this.loadingVisit = true;
    this.error = null;

    this.svc.getById(id).subscribe({
      next: v => {
        this.visitId = v.id;
        this.populateFromVisit(v);
        this.loadingVisit = false;
      },
      error: () => {
        this.error = 'Could not load vessel visit.';
        this.loadingVisit = false;
      }
    });
  }

  onSelectVisit(id: string): void {
    if (!id) return;
    this.selectedVisitId = id;
    this.loadVisit(id);
  }

  // ----------------- Preencher form com a visita -----------------
  private populateFromVisit(v: VesselVisitDto): void {
    this.form.patchValue({
      id: v.id,
      dockId: v.dockId?.entityID ?? '',
      representativeId: v.representativeId ?? '',
      captainName: v.crewInfo?.captainName ?? '',
      etaLocal: this.toLocalDatetime(v.eta),
      etdLocal: this.toLocalDatetime(v.etd),
    });

    // crew members
    this.crewMembers.clear();
    const crewArr = v.crewInfo?.crewMembers ?? [];
    crewArr.forEach(cm => this.crewMembers.push(this.newCrewMember(cm)));

    // security officers
    this.securityOfficers.clear();
    const secArr = v.crewInfo?.securityOfficers ?? [];
    secArr.forEach(so => this.securityOfficers.push(this.newSecurityOfficer(so)));

    // manifests
    this.manifests.clear();
    const manArr = v.manifests ?? [];
    manArr.forEach(m => this.manifests.push(this.newManifest(m)));
  }

  // ----------------- Helpers arrays -----------------
  containersOf(manifestIndex: number): FormArray {
    return this.manifests.at(manifestIndex).get('containers') as FormArray;
  }

  addCrewMember() {
    this.crewMembers.push(this.newCrewMember());
  }
  removeCrewMember(i: number) {
    this.crewMembers.removeAt(i);
  }

  addSecurityOfficer() {
    this.securityOfficers.push(this.newSecurityOfficer());
  }
  removeSecurityOfficer(i: number) {
    this.securityOfficers.removeAt(i);
  }

  addManifest() {
    this.manifests.push(this.newManifest());
  }
  removeManifest(i: number) {
    this.manifests.removeAt(i);
  }

  addContainer(mi: number) {
    this.containersOf(mi).push(this.newContainer());
  }
  removeContainer(mi: number, ci: number) {
    this.containersOf(mi).removeAt(ci);
  }

  // ----------------- Pick de templates -----------------
  onPickExistingManifest(mi: number, manifestId: string) {
    if (!manifestId) return;
    const found = this.existingManifests.find(m => m.id === manifestId);
    if (!found) return;

    const group = this.manifests.at(mi) as FormGroup;
    group.patchValue({
      id: found.id,
      description: found.description,
      cargoType: found.cargoType
    });

    const containersFA = group.get('containers') as FormArray;
    containersFA.clear();
    for (const c of found.containers ?? []) {
      containersFA.push(this.newContainer(c));
    }
  }

  onPickExistingContainer(mi: number, ci: number, containerId: string) {
    if (!containerId) return;
    const found = this.existingContainers.find(c => c.id === containerId);
    if (!found) return;

    const group = this.containersOf(mi).at(ci) as FormGroup;
    group.patchValue({
      id: found.id,
      description: found.description ?? '',
      row: found.spaceStruct?.row ?? 0,
      bay: found.spaceStruct?.bay ?? 0,
      tier: found.spaceStruct?.tier ?? 0,
    });
  }

  // ----------------- Datas -----------------
  private toLocalDatetime(iso: string): string {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mi = String(d.getMinutes()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}T${hh}:${mi}`;
  }

  private toUtcIso(local?: string | null): string | null {
    if (!local) return null;
    const d = new Date(local);
    if (isNaN(d.getTime())) return null;
    return d.toISOString();
  }

  // ----------------- Guardar (update in-progress) -----------------
  save(): void {
    if (!this.selectedVisitId) {
      this.error = 'Select a vessel visit to edit.';
      return;
    }

    if (this.form.invalid) {
      this.error = 'Please fill in all required fields.';
      return;
    }

    this.loading = true;
    this.error = null;
    this.success = null;

    const v = this.form.getRawValue() as any;

    const etaIso = this.toUtcIso(v.etaLocal ?? '');
    const etdIso = this.toUtcIso(v.etdLocal ?? '');

    if (!etaIso || !etdIso) {
      this.loading = false;
      this.error = 'ETA and ETD must be valid dates.';
      return;
    }

    const captainName: string = (v.captainName ?? '').trim();
    const crewMembersArr = (this.crewMembers.value ?? []) as any[];
    const securityArr = (this.securityOfficers.value ?? []) as any[];
    const manifestsArr = (this.manifests.value ?? []) as any[];

    // regra 1: captain -> pelo menos 1 crew member
    if (captainName && crewMembersArr.length === 0) {
      this.loading = false;
      this.error = 'If you provide a captain, you must add at least one crew member.';
      return;
    }

    // regra 2: Hazmat/Dangerous + crew info -> pelo menos 1 security officer
    const hasDangerousCargo = manifestsArr.some((m: any) =>
      m.cargoType === 'Hazmat' || m.cargoType === 'Dangerous'
    );
    const hasSomeCrewInfo =
      !!captainName || crewMembersArr.length > 0 || securityArr.length > 0;

    if (hasDangerousCargo && hasSomeCrewInfo && securityArr.length === 0) {
      this.loading = false;
      this.error = 'For Hazmat/Dangerous cargo you must add at least one security officer.';
      return;
    }

    // ---- CrewInformationDto (ou null) ----
    let crewInfo: CrewInformationDto | null = null;
    if (hasSomeCrewInfo) {
      crewInfo = {
        captainName,
        crewMembersNumber: crewMembersArr.length,
        crewMembers: crewMembersArr.map((cm: any) => ({
          citizenId: (cm.citizenId ?? '').toString().trim(),
          name: {
            firstName: (cm.firstName ?? '').toString().trim(),
            lastName: (cm.lastName ?? '').toString().trim(),
            entityID: (cm.citizenId ?? '').toString().trim(),
          },
          nationality: (cm.nationality ?? '').toString().trim(),
        })),
        securityOfficers: securityArr.length
          ? securityArr.map((so: any) => ({
            firstName: (so.firstName ?? '').toString().trim(),
            lastName: (so.lastName ?? '').toString().trim(),
            entityID: `${(so.firstName ?? '').toString().trim()} ${(so.lastName ?? '')
              .toString()
              .trim()}`.trim(),
          }))
          : null,
      };
    }

    // ---- Manifests: construir payload com "space" ----
    const manifestsPayload = manifestsArr.length
      ? manifestsArr.map((m: any) => {
        const containersArr = (m.containers ?? []) as any[];
        return {
          id: (m.id ?? '').toString().trim(),
          description: (m.description ?? '').toString().trim(),
          cargoType: m.cargoType as CargoType,
          containers: containersArr.length
            ? containersArr.map((c: any) => ({
              id: (c.id ?? '').toString().trim(),
              description: c.description?.toString().trim() || null,
              // BACKEND espera "space" aqui
              space: {
                row: Number(c.row) || 0,
                bay: Number(c.bay) || 0,
                tier: Number(c.tier) || 0,
              },
            }))
            : null,
        };
      })
      : null;

    // ---- Patch para o endpoint de update ----
    const patch: any = {
      etaUtc: etaIso,
      etdUtc: etdIso,
      crewInfo,
      manifests: manifestsPayload,
    };

    this.svc.editInProgress(this.visitId, patch).subscribe({
      next: () => {
        this.loading = false;
        this.success = 'Vessel visit successfully updated.';
        this.router.navigate(['/app/vessel-visits']);
      },
      error: err => {
        this.loading = false;
        this.error =
          err?.error?.message ??
          'Failed to update vessel visit. Please check the data or try again.';
      },
    });
  }

  cancel() {
    this.router.navigate(['/app/vessel-visits']);
  }
}


