import {Component, inject} from '@angular/core';
import {CommonModule} from '@angular/common';
import {PlanningService} from '../services/planning.service';
import {ProposedAssignmentDto, RebalanceResultDto} from '../models/planning.dto';
import {FormBuilder, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import {VesselVisitService} from '../../vessel-visits/services/vessel-visit.service';
import {forkJoin} from 'rxjs';
import Swal from 'sweetalert2';
import {switchMap} from 'rxjs/operators';
import {LogService} from '../../../core/log.service';

@Component({
  selector: 'app-rebalance-docks',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './rebalance-docks.component.html',
  styleUrls: ['./rebalance-docks.component.scss'],
})
export class RebalanceDocksComponent {
  private service = inject(PlanningService);
  private vesselVisitService = inject(VesselVisitService);
  private appLogService = inject(LogService);
  public form: FormGroup;
  public loading: boolean = false;
  public error: string | null = null;
  public success: string | null = null;
  public result: RebalanceResultDto | null = null;

  private showSuccessToast(message: string) {
    Swal.fire({
      icon: 'success',
      title: message,
      timer: 3000,
      showConfirmButton: false,
      toast: true,
      position: 'top-end',
      background: '#0f172a',
      color: '#ffffff'
    });
  }

  constructor(private fb: FormBuilder) {
    this.form = this.fb.group({
      date: ['', Validators.required],
    });
  }

  submit() {
    if (this.form.invalid) return;

    this.loading = true;
    this.error = null;
    this.result = null;

    this.service.computeDockRebalance(this.form.value.date).subscribe({
      next: (data) => {
        this.loading = false;
        this.result = data;
        this.success = 'Dock rebalancing proposal generated successfully.';
      },
      error: () => {
        this.loading = false;
        this.error = 'Error generating rebalancing proposal.';
      }
    });
  }

  applyReassignment(assignment: ProposedAssignmentDto) {
    Swal.fire({
      title: 'Confirm Reassignment?',
      html: `Move <strong>${assignment.visitId}</strong> to <strong>${assignment.proposedDock}</strong>?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Yes, Reassign',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#2563eb',
      reverseButtons: true
    }).then((result) => {
      if (result.isConfirmed) {
        this.loading = true;

        const actionText = this.result?.rebalance_actions.find(a => a.includes(assignment.visitId)) || '';
        const technicalReason = actionText.includes('. Reason: ')
          ? actionText.split('. Reason: ')[1]
          : 'Optimization redistribution';

        this.vesselVisitService.reassignDock(assignment.visitId, assignment.proposedDock).pipe(
          switchMap(() => this.appLogService.logRebalance({
            visitId: assignment.visitId,
            vesselImo: assignment.vesselImo,
            originalDock: assignment.initialDock,
            updatedDock: assignment.proposedDock,
            reason: technicalReason
          }))
        ).subscribe({
          next: () => {
            this.loading = false;
            this.showSuccessToast('Vessel reassigned successfully');
            this.submit();
          },
          error: (err) => {
            this.loading = false;
            Swal.fire('Error', err.error?.message || 'Failed to reassign dock.', 'error');
          }
        });
      }
    });
  }

  applyAllChanges() {
    const changes = this.result?.proposed_assignments.filter(
      a => a.initialDock !== a.proposedDock
    ) || [];

    if (changes.length === 0) return;

    Swal.fire({
      title: 'Apply All Recommended Moves?',
      text: `This will update ${changes.length} vessel assignments at once.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Apply All Changes',
      confirmButtonColor: '#16a34a',
      cancelButtonText: 'Review First',
      showLoaderOnConfirm: true,
      preConfirm: () => {
        const requests = changes.map(item => {
          const actionText = this.result?.rebalance_actions.find(a => a.includes(item.visitId)) || '';
          const technicalReason = actionText.includes('. Reason: ')
            ? actionText.split('. Reason: ')[1]
            : 'Optimization redistribution';

          return this.vesselVisitService.reassignDock(item.visitId, item.proposedDock).pipe(
            switchMap(() => this.appLogService.logRebalance({
              visitId: item.visitId,
              vesselImo: item.vesselImo,
              originalDock: item.initialDock,
              updatedDock: item.proposedDock,
              reason: technicalReason
            }))
          );
        });

        return forkJoin(requests).toPromise()
          .catch((err) => {
            Swal.showValidationMessage(`Operation failed: ${err.error?.message || err.message}`);
          });
      },
      allowOutsideClick: () => !Swal.isLoading()
    }).then((result) => {
      if (result.isConfirmed) {
        Swal.fire({
          icon: 'success',
          title: 'Optimized!',
          text: 'All vessels have been relocated and actions have been logged.',
          timer: 3000
        });
        this.submit();
      }
    });
  }
}
