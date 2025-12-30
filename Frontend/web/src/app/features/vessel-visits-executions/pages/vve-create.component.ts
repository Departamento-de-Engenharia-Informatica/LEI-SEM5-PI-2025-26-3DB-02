import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

import { VesselVisitExecutionService } from '../services/vessel-visit-execution.service';
import { OperationsPlansService } from '../../operations-plans/services/operation-plans.service';
import { OperationPlans } from '../../operations-plans/models/operation-plans.dto';

@Component({
  selector: 'app-vve-create',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './vve-create.component.html',
  styleUrls: ['./vve-create.component.scss']
})
export class VveCreateComponent implements OnInit {
  private vveService = inject(VesselVisitExecutionService);
  private plansService = inject(OperationsPlansService);

  loading = false;

  /** Selection */
  operationPlans: OperationPlans[] = [];
  operationPlanIds: string[] = [];
  vvnIds: string[] = [];

  operationalPlanId = '';
  vvnId = '';

  /** VVE fields */
  vesselId = '';
  actualDockId = '';
  arrivalTime = '';
  impactsOperations = false;

  ngOnInit(): void {
    this.plansService.listAllOperationPlans().subscribe({
      next: plans => {
        this.operationPlans = plans;
        this.operationPlanIds = plans.map(p => p.id);
      },
      error: err => console.error('Failed to load operation plans', err)
    });
  }

  onPlanChange(planId: string) {
    this.operationalPlanId = planId;
    this.vvnId = '';
    this.vvnIds = [];

    const plan = this.operationPlans.find(p => p.id === planId);
    if (plan) {
      this.vvnIds = plan.plans.map(p => p.vvnId);
    }
  }

  onVvnChange(vvnId: string) {
    this.vvnId = vvnId;

    const plan = this.operationPlans.find(
      p => p.id === this.operationalPlanId
    );

    const selectedVvn = plan?.plans.find(
      p => p.vvnId === vvnId
    );

    if (!selectedVvn) {
      this.vesselId = '';
      this.actualDockId = '';
      return;
    }

    // 🔥 AUTO-FILL FROM VVN
    this.vesselId = selectedVvn.vesselId;
    this.actualDockId = selectedVvn.dockId;

    // Optional defaults
    this.impactsOperations = true;
  }


  onCreate() {
    this.loading = true;

    const payload = {
      vvnId: this.vvnId,
      vesselId: this.vesselId,
      actualArrivalTime: new Date(this.arrivalTime).toISOString(),
      actualDockId: this.actualDockId,
      impactsOperations: this.impactsOperations
    };

    this.vveService.create(payload).subscribe({
      next: created => {
        this.loading = false;

        Swal.fire({
          title: 'Execution Started',
          html: `
            <strong>${created.id}</strong><br/>
            Status: <b>${created.status.toUpperCase()}</b>
          `,
          icon: 'success',
          background: '#0f172a',
          color: '#eaf2ff',
          confirmButtonColor: '#1d4ed8'
        });

        this.resetForm();
      },
      error: err => {
        this.loading = false;
        Swal.fire({
          title: 'Creation Failed',
          text: err?.error?.error || 'Unable to create VVE.',
          icon: 'error',
          background: '#1e1b1b',
          color: '#fecaca'
        });
      }
    });
  }

  resetForm() {
    this.operationalPlanId = '';
    this.vvnId = '';
    this.vvnIds = [];

    this.vesselId = '';
    this.actualDockId = '';
    this.arrivalTime = '';
    this.impactsOperations = false;
  }

}
