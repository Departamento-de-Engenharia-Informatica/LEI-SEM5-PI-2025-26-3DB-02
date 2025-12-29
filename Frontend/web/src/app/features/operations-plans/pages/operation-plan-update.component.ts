import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

import { OperationsPlansService } from '../services/operation-plans.service';
import { OperationPlans, OperationPlan } from '../models/operation-plans.dto';

@Component({
  selector: 'app-operation-plan-update',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './operation-plan-update.component.html',
  styleUrls: ['./operation-plan-update.component.scss']
})
export class OperationPlanUpdateComponent implements OnInit {
  private service = inject(OperationsPlansService);

  loading = false;

  operationalPlanId = '';
  vvnId = '';
  reasonForChange = '';

  /** Editable fields */
  changes: {
    startHour: number | null;
    endHour: number | null;
    dockId: string;
    craneId: string;
  } = {
    startHour: null,
    endHour: null,
    dockId: '',
    craneId: ''
  };

  /** Dropdown data */
  operationPlans: OperationPlans[] = [];
  operationPlanIds: string[] = [];
  vvnIds: string[] = [];

  ngOnInit(): void {
    this.service.listAllOperationPlans().subscribe({
      next: (plans) => {
        this.operationPlans = plans;
        this.operationPlanIds = plans.map(plan => plan.id); // fill operational plan dropdown
      },
      error: (err) => {
        console.error('Failed to load plans', err);
      }
    });
  }

  /** When user selects an operational plan, update VVN dropdown based on its plans */
  onPlanChange(planId: string) {
    this.operationalPlanId = planId;
    this.vvnId = ''; // reset selected VVN

    const selectedPlan = this.operationPlans.find(plan => plan.id === planId);

    if (selectedPlan) {
      // Extract all VVNs from the selected plan's `plans` array
      this.vvnIds = selectedPlan.plans.map(p => p.vvnId);
    } else {
      this.vvnIds = [];
    }
  }

  /** When user selects a VVN */
  onVvnChange(vvnId: string) {
    this.vvnId = vvnId;
  }

  submit(): void {
    if (!this.operationalPlanId || !this.vvnId || !this.reasonForChange) {
      Swal.fire({
        icon: 'warning',
        title: 'Missing information',
        text: 'Operational Plan ID, VVN ID and Reason are required.',
        background: '#020617',
        color: '#e5e7eb'
      });
      return;
    }

    this.loading = true;

    this.service.updateOperationPlan(this.operationalPlanId, this.vvnId, {
      reasonForChange: this.reasonForChange,
      ...this.changes
    }).subscribe({
      next: () => {
        this.loading = false;
        Swal.fire({
          icon: 'success',
          title: 'Operation Updated',
          text: 'The operation plan was successfully updated.',
          background: '#020617',
          color: '#e5e7eb'
        });
      },
      error: (err) => {
        this.loading = false;
        Swal.fire({
          icon: 'error',
          title: 'Update Failed',
          text: err?.error?.message || err?.error?.error || 'Unexpected error',
          background: '#020617',
          color: '#fecaca'
        });
      }
    });
  }

  reset(): void {
    this.operationalPlanId = '';
    this.vvnId = '';
    this.vvnIds = [];
    this.reasonForChange = '';
    this.changes = {
      startHour: null,
      endHour: null,
      dockId: '',
      craneId: ''
    };
  }
}
