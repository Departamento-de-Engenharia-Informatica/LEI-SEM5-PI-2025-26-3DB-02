import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { VesselService } from '../services/vessel.service';
import { VesselDto, ImoNumber, VesselPriority } from '../models/vessel.dto';

@Component({
  selector: 'app-vessel-edit',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './edit.component.html',
  styleUrls: ['./edit.component.scss']
})
export class VesselEditComponent implements OnInit {
  vessels: VesselDto[] = [];
  loading = false;
  errorMessage: string | null = null;
  selectedVessel: VesselDto | null = null;
  form!: FormGroup;

  private fb = inject(FormBuilder);
  private svc = inject(VesselService);
  private router = inject(Router);

  /**
   * Priority options for the template (same union as in dto):
   * type VesselPriority = 'High' | 'Normal' | 'Low';
   */
  readonly priorityOptions: { key: VesselPriority; label: string }[] = [
    { key: 'High',   label: 'High' },
    { key: 'Normal', label: 'Normal' },
    { key: 'Low',    label: 'Low' },
  ];

  ngOnInit(): void {
    this.form = this.fb.group({
      id: ['', [Validators.required]],          // numeric IMO
      firstName: ['', [Validators.required]],
      lastName: ['', [Validators.required]],
      description: ['', [Validators.required]],
      vesselType: ['', [Validators.required]],  // just the type name for now
      priority: ['Normal', [Validators.required]],    // 'High' | 'Normal' | 'Low'
      operator: this.fb.group({
        firstName: ['', [Validators.required]],
        lastName: ['', [Validators.required]]
      }),
      ownerId: ['', [Validators.required]],
    });

    this.loadAllVessels();
  }

  loadAllVessels() {
    this.loading = true;
    this.errorMessage = null;
    this.svc.getAll().subscribe({
      next: (data) => {
        this.vessels = data;
        this.loading = false;
      },
      error: () => {
        this.errorMessage = 'Failed to load vessels.';
        this.loading = false;
      }
    });
  }

  editVessel(vessel: VesselDto) {
    this.selectedVessel = vessel;
    console.log('Editing vessel:', vessel);

    this.form.setValue({
      id: vessel.id.number, // numeric part of Imo
      firstName: vessel.name.firstName,
      lastName: vessel.name.lastName,
      description: vessel.description || '',
      vesselType: vessel.vesselType.id.firstName,
      priority: vessel.priority, // string: 'High' | 'Normal' | 'Low'
      operator: {
        firstName: vessel.operator.firstName,
        lastName: vessel.operator.lastName,
      },
      ownerId: vessel.ownerId || ''
    });
  }

  saveVessel() {
    if (this.form.invalid || !this.selectedVessel) {
      this.errorMessage = 'Please fill in all fields correctly.';
      return;
    }

    const formVal = this.form.value;

    let imo: ImoNumber;
    try {
      // validate IMO
      imo = new ImoNumber(Number(formVal.id));
    } catch (e: any) {
      this.errorMessage = e?.message || 'Invalid IMO number';
      return;
    }

    const updatedVessel: VesselDto = {
      ...this.selectedVessel,
      id: {
        number: imo.number,
        entityID: imo.asString()
      },
      name: {
        firstName: (formVal.firstName ?? '').trim(),
        lastName: (formVal.lastName ?? '').trim()
      },
      description: (formVal.description ?? '').trim(),
      vesselType: {
        ...this.selectedVessel.vesselType,
        id: {
          firstName: (formVal.vesselType ?? '').trim(),
          lastName: this.selectedVessel.vesselType.id.lastName
        }
      },
      priority: (formVal.priority ?? 'Normal') as VesselPriority,
      operator: {
        firstName: (formVal.operator?.firstName ?? '').trim(),
        lastName: (formVal.operator?.lastName ?? '').trim()
      },
      ownerId: (formVal.ownerId ?? '').trim()
    };

    this.loading = true;
    this.errorMessage = null;

    this.svc.update(updatedVessel).subscribe({
      next: () => {
        this.loading = false;
        this.selectedVessel = null;
        this.loadAllVessels();
        this.router.navigate(['/app/vessels']);
      },
      error: () => {
        this.errorMessage = 'Failed to update vessel';
        this.loading = false;
      }
    });
  }

  getErrorMessage(): string | null {
    return this.errorMessage;
  }

  getLoadingState() {
    return this.loading;
  }

  getVessels() {
    return this.vessels;
  }
}
