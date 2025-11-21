import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { VesselService } from '../services/vessel.service';
import { VesselTypeService } from '../../vessel-types/services/vessel-type.service';
import { VesselTypeDto } from '../../vessel-types/models/vessel-type.dto';
import { ShippingAgentOrgService } from '../../shipping-agents/orgs/services/shipping-agent-org.service';
import {
  CreatingVesselDto,
  ImoNumber,
  VesselPriority,
  isValidImo
} from '../models/vessel.dto';

@Component({
  selector: 'app-vessel-create',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './create.component.html',
  styleUrls: ['./create.component.scss'],
})
export class VesselCreateComponent implements OnInit {
  private fb = inject(FormBuilder);
  private svc = inject(VesselService);
  private router = inject(Router);
  private vesselTypeSvc = inject(VesselTypeService);
  private shippingAgentSvc = inject(ShippingAgentOrgService);

  vesselTypes: VesselTypeDto[] = [];
  ownerIds: { id: string; name: string }[] = [];
  form!: FormGroup;
  loading = false;
  error: string | null = null;
  success: string | null = null;

  /** Matches union type: 'High' | 'Normal' | 'Low' */
  readonly priorityOptions: { key: VesselPriority; label: string }[] = [
    { key: 'High',   label: 'High' },
    { key: 'Normal', label: 'Normal' },
    { key: 'Low',    label: 'Low' },
  ];

  ngOnInit(): void {
    this.form = this.fb.group({
      id: ['', [Validators.required]],                // IMO as string
      firstName: ['', [Validators.required]],
      lastName: ['', [Validators.required]],
      description: ['', [Validators.required]],
      vesselType: [null, [Validators.required]],      // <-- full VesselTypeDto, not string
      priority: ['Normal' as VesselPriority, [Validators.required]],
      operatorFirstName: ['', [Validators.required]],
      operatorLastName: ['', [Validators.required]],
      ownerId: ['', [Validators.required]],
    });

    this.vesselTypeSvc.getAll().subscribe({
      next: (types: VesselTypeDto[]) => {
        this.vesselTypes = types;
      },
      error: () => {
        this.error = 'Failed to load vessel types.';
      },
    });

    this.shippingAgentSvc.getAll().subscribe({
      next: (orgs) => {
        this.ownerIds = orgs.map((org) => ({
          id: org.taxNumber.entityID,
          name: `${org.taxNumber.entityID} - ${org.name.firstName} ${org.name.lastName}`,
        }));
      },
      error: () => {
        this.error = 'Failed to load owner IDs.';
      },
    });
  }

  createVessel() {
    if (this.form.invalid) {
      this.error = 'Please fill in all fields correctly.';
      return;
    }

    const {
      id,
      firstName,
      lastName,
      description,
      vesselType,
      priority,
      operatorFirstName,
      operatorLastName,
      ownerId,
    } = this.form.value;

    this.loading = true;
    this.error = null;

    // 1) IMO validation (frontend) to avoid backend 500
    const rawImo = Number(id);
    if (!isValidImo(rawImo)) {
      this.error = `Invalid IMO number '${id}'. Please enter a valid 7-digit IMO.`;
      this.loading = false;
      return;
    }

    let imoObj: ImoNumber;
    try {
      imoObj = new ImoNumber(rawImo);
    } catch (e: any) {
      this.error = e?.message || 'Invalid IMO number.';
      this.loading = false;
      return;
    }

    // 2) vesselType is the full object selected from the dropdown
    const selectedType = vesselType as VesselTypeDto;

    const vesselDto: CreatingVesselDto = {
      id: imoObj,
      name: {
        firstName: (firstName ?? '').trim(),
        lastName: (lastName ?? '').trim(),
      },
      description: (description ?? '').trim(),

      // 🔥 Send the existing type back as-is (with real dimensions & capacity)
      vesselType: selectedType,

      priority: (priority ?? 'Normal') as VesselPriority,
      operator: {
        firstName: (operatorFirstName ?? '').trim(),
        lastName: (operatorLastName ?? '').trim(),
      },
      ownerId: (ownerId ?? '').trim(),
    };

    this.svc.create(vesselDto).subscribe({
      next: () => {
        this.loading = false;
        this.success = 'Vessel created successfully!';

        // Reset form to prepare for another creation
        this.form.reset();
        this.success = 'Vessel created successfully!';  // show success message
      },
      error: (err: any) => {
        this.error = err?.error?.message || 'Request failed. Check API and proxy settings.';
        this.loading = false;
      },
    });
  }

  cancelCreation() {
    this.form.reset();
  }
}
