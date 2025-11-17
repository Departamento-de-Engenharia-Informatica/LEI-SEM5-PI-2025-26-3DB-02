import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { Router } from '@angular/router';
import { VesselVisitService } from '../services/vessel-visit.service';
import {
  CargoManifestDto,
  CargoType,
  ContainerDto,
  CreatingVesselVisitDto,
  CrewInformationDto
} from '../models/vessel-visit.dto';
import { DockService } from '../../docks/services/dock.service';
import { DockDto } from '../../docks/models/dock.dto';


@Component({
  selector: 'app-vessel-visit-create',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './create.component.html',
  styleUrls: ['./create.component.scss'],
})
export class VesselVisitCreateComponent {
  private fb = inject(FormBuilder);
  private svc = inject(VesselVisitService);
  private router = inject(Router);
  private dockSvc = inject(DockService);

  // options for CargoType
  readonly cargoTypes: CargoType[] = [
    'General', 'Reefer', 'Hazmat', 'Oversize', 'Dangerous'
  ];

  // 🔹 Preenchidos no ngOnInit a partir do service
  existingManifests: CargoManifestDto[] = [];
  existingContainers: ContainerDto[] = [];

  docks: DockDto[] = [];

  form = this.fb.group({
    id: ['', [Validators.required, Validators.minLength(3)]],

    etaLocal: ['', Validators.required],  // datetime-local
    etdLocal: ['', Validators.required],  // datetime-local

    dockId: ['', Validators.required],
    representativeId: ['', Validators.required],

    // crew info (opcional)
    captainName: [''],
    crewMembers: this.fb.array([] as FormGroup[]),
    securityOfficers: this.fb.array([] as FormGroup[]),

    // manifests (0..n)
    manifests: this.fb.array([] as FormGroup[]),
  });

  loading = false;
  success: string | null = null;
  error: string | null = null;

  ngOnInit(): void {
    // Carregar templates de manifests já existentes
    this.svc.listManifestTemplates().subscribe({
      next: ms => this.existingManifests = ms,
      error: () => { /* se falhar, continua vazio */ }
    });

    // Carregar templates de containers já existentes
    this.svc.listContainerTemplates().subscribe({
      next: cs => this.existingContainers = cs,
      error: () => { /* idem */ }
    });

    // carregar todas as docks disponíveis
    this.dockSvc.listAll().subscribe({
      next: ds => this.docks = ds,
      error: () => { /* se falhar, o utilizador ainda pode escrever o ID à mão (fallback no HTML) */ }
    });
  }

  // -------- getters para os FormArray --------
  get crewMembers(): FormArray {
    return this.form.get('crewMembers') as FormArray;
  }

  get securityOfficers(): FormArray {
    return this.form.get('securityOfficers') as FormArray;
  }

  get manifests(): FormArray {
    return this.form.get('manifests') as FormArray;
  }

  // -------- helpers para criar grupos --------
  private newCrewMember(): FormGroup {
    return this.fb.group({
      citizenId: ['', Validators.required],
      firstName: ['', Validators.required],
      lastName: ['', Validators.required],
      nationality: ['', Validators.required],
    });
  }

  private newSecurityOfficer(): FormGroup {
    return this.fb.group({
      firstName: ['', Validators.required],
      lastName: ['', Validators.required],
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

  // -------- handlers de add/remove --------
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

  containersOf(manifestIndex: number): FormArray {
    return (this.manifests.at(manifestIndex).get('containers') as FormArray);
  }

  addContainer(manifestIndex: number) {
    this.containersOf(manifestIndex).push(this.newContainer());
  }

  removeContainer(manifestIndex: number, containerIndex: number) {
    this.containersOf(manifestIndex).removeAt(containerIndex);
  }


  // -------- pick existing manifest/container --------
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

  // -------- util: datetime-local -> ISO UTC --------
  private toUtcIso(local?: string | null): string | null {
    if (!local) return null;
    const d = new Date(local);
    if (isNaN(d.getTime())) return null;
    return d.toISOString();
  }


  // -------- submit --------
  submit() {
    if (this.form.invalid) {
      this.error = 'Please fill in all required fields.';
      return;
    }

    this.loading = true;
    this.error = null;
    this.success = null;

    const v = this.form.value as any;

    const etaIso = this.toUtcIso(v.etaLocal ?? '');
    const etdIso = this.toUtcIso(v.etdLocal ?? '');

    if (!etaIso || !etdIso) {
      this.loading = false;
      this.error = 'ETA and ETD must be valid dates.';
      return;
    }

    const id = (v.id ?? '').toString().trim();
    const dockId = (v.dockId ?? '').toString().trim();
    const representativeId = (v.representativeId ?? '').toString().trim();

    const captainName = (v.captainName ?? '').toString().trim();
    const crewMembersArr = (this.crewMembers.value ?? []) as any[];
    const securityArr = (this.securityOfficers.value ?? []) as any[];
    const manifestsArr = (this.manifests.value ?? []) as any[];

    // --- validações de negócio básicas no frontend ---
    // 1) Se existe captain, tem de haver pelo menos 1 crew member
    if (captainName && crewMembersArr.length === 0) {
      this.loading = false;
      this.error = 'If you provide a captain, you must add at least one crew member.';
      return;
    }

    // 2) Se há cargo Dangerous/Hazmat e existe crewInfo, tem de haver pelo menos 1 security officer
    const hasDangerousCargo = manifestsArr.some(m =>
      m.cargoType === 'Hazmat' || m.cargoType === 'Dangerous'
    );

    const hasSomeCrewInfo =
      !!captainName || crewMembersArr.length > 0 || securityArr.length > 0;

    if (hasDangerousCargo && hasSomeCrewInfo && securityArr.length === 0) {
      this.loading = false;
      this.error = 'For Hazmat/Dangerous cargo you must add at least one security officer.';
      return;
    }

    // -------- Crew Info --------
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
            entityID: (cm.citizenId ?? '').toString().trim(), // usamos o citizenId como entityID
          },
          nationality: (cm.nationality ?? '').toString().trim(),
        })),
        securityOfficers: securityArr.length
          ? securityArr.map((so: any) => ({
            firstName: (so.firstName ?? '').toString().trim(),
            lastName: (so.lastName ?? '').toString().trim(),
            entityID: `${(so.firstName ?? '').toString().trim()} ${(so.lastName ?? '').toString().trim()}`,
          }))
          : null,
      };
    }

    // -------- Manifests --------
    const manifests = manifestsArr.length
      ? manifestsArr.map((m: any) => {
        const containersArr = (m.containers ?? []) as any[];

        return {
          id: (m.id ?? '').toString().trim(),
          description: (m.description ?? '').toString().trim(),
          cargoType: m.cargoType as CargoType,
          containers: containersArr.length
            ? containersArr.map((c: any) => ({
              id: (c.id ?? '').toString().trim(),
              description: (c.description ?? '').toString().trim() || null,
              spaceStruct: {
                row: Number(c.row) || 0,
                bay: Number(c.bay) || 0,
                tier: Number(c.tier) || 0,
              },
            }))
            : null,
        };
      })
      : null;

    // -------- DTO que segue interface --------
    const dto: CreatingVesselVisitDto = {
      id: v.id.trim(),
      etaUtc: etaIso,
      etdUtc: etdIso,
      dockId: dockId,
      representativeId: v.representativeId.trim(),
      crewInfo,
      manifests,
    };

    // -------- Playload that backend accepts --------
    const payload: any = {
      id: dto.id,
      etaUtc: dto.etaUtc,
      etdUtc: dto.etdUtc,

      assignedDockId: dto.dockId,

      representativeId: dto.representativeId,
      crewInfo: dto.crewInfo,

      manifests: dto.manifests
        ? dto.manifests.map(m => ({
          id: m.id,
          description: m.description,
          cargoType: m.cargoType,
          containers: m.containers
            ? m.containers.map(c => ({
              id: c.id,
              description: c.description,
              // backend requer "space"
              space: {
                row: c.spaceStruct.row,
                bay: c.spaceStruct.bay,
                tier: c.spaceStruct.tier,
              },
            }))
            : null,
        }))
        : null,
    };

    // -------- call API --------
    this.svc.create(payload).subscribe({
      next: () => {
        this.loading = false;
        this.success = 'Vessel visit successfully created.';
        this.router.navigate(['/app/vessel-visits']);
      },
      error: err => {
        this.loading = false;
        this.error =
          err?.error?.message ??
          'Failed to create vessel visit. Please check the data or try again.';
      },
    });
  }

  cancel() {
    this.router.navigate(['/app/vessel-visits']);
  }
}
