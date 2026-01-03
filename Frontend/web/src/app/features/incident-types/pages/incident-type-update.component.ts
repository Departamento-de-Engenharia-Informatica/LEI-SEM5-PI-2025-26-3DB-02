import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { IncidentTypesService } from '../services/incident-types.service';
import { IncidentTypeDto } from '../models/incident-type.dto';

@Component({
  selector: 'app-incident-type-update',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './incident-type-update.component.html',
  styleUrls: ['./incident-type-update.component.scss']
})
export class IncidentTypeUpdateComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private service = inject(IncidentTypesService);

  loading = true;
  fetchingDetails = false;
  saving = false;

  error: string | null = null;

  ids: string[] = [];
  selectedId: string | null = null;

  private readonly allowedSeverities = new Set(['MINOR', 'MAJOR', 'CRITICAL']);

  form = this.fb.nonNullable.group({
    id: this.fb.nonNullable.control('', [Validators.required]),
    name: this.fb.nonNullable.control({ value: '', disabled: true }, [Validators.required]),
    description: this.fb.nonNullable.control({ value: '', disabled: true }, [Validators.required]),
    severity: this.fb.nonNullable.control({ value: '', disabled: true }, [Validators.required])
  });

  ngOnInit(): void {
    this.loadIds();
  }

  private loadIds(): void {
    this.loading = true;
    this.error = null;

    this.service.list({}).subscribe({
      next: (res: any) => {
        const list = Array.isArray(res) ? res : [];
        this.ids = list
          .map((x: any) => x?.id)
          .filter((x: any) => typeof x === 'string' && x.trim().length > 0);

        this.loading = false;

        this.selectedId = null;
        this.form.patchValue({ id: '' }, { emitEvent: false });
        this.disableDetailsFields(true);
      },
      error: (err: any) => {
        this.loading = false;
        const msg = this.readError(err, 'Failed to load incident type IDs.');
        this.error = msg;

        Swal.fire({
          title: 'Load failed',
          text: msg,
          icon: 'error',
          background: '#1e1b1b',
          color: '#fecaca',
          confirmButtonColor: '#ef4444'
        });
      }
    });
  }

  onIdChanged(): void {
    const id = (this.form.getRawValue().id ?? '').trim();
    this.selectedId = id.length ? id : null;

    this.error = null;

    if (!this.selectedId) {
      this.disableDetailsFields(true);
      return;
    }

    this.fetchDetails(this.selectedId);
  }

  private fetchDetails(id: string): void {
    this.fetchingDetails = true;
    this.error = null;

    this.disableDetailsFields(true);

    this.service.list({ id }).subscribe({
      next: (res: any) => {
        const it = Array.isArray(res) ? res[0] : null;

        if (!it) {
          this.fetchingDetails = false;
          this.error = 'Incident Type not found.';

          Swal.fire({
            title: 'Not found',
            text: `Incident Type ${id} was not found.`,
            icon: 'warning',
            background: '#0f172a',
            color: '#eaf2ff',
            confirmButtonColor: '#1d4ed8'
          });
          return;
        }

        this.form.patchValue(
          {
            id: it.id ?? id,
            name: it.name ?? '',
            description: it.description ?? '',
            severity: this.normalizeSeverity(it.severity)
          },
          { emitEvent: false }
        );

        this.enableDetailsFields();
        this.fetchingDetails = false;
      },
      error: (err: any) => {
        this.fetchingDetails = false;
        const msg = this.readError(err, 'Failed to load Incident Type details.');
        this.error = msg;

        Swal.fire({
          title: 'Load failed',
          text: msg,
          icon: 'error',
          background: '#1e1b1b',
          color: '#fecaca',
          confirmButtonColor: '#ef4444'
        });
      }
    });
  }

  submit(): void {
    if (this.form.invalid || this.saving || !this.selectedId) return;

    const raw = this.form.getRawValue();

    const dto: IncidentTypeDto = {
      id: raw.id,
      name: raw.name,
      description: raw.description,
      severity: this.normalizeSeverity(raw.severity)
    } as IncidentTypeDto;

    if (!dto.severity) {
      const msg = 'Invalid severity. Allowed: MINOR, MAJOR, CRITICAL.';
      this.error = msg;

      Swal.fire({
        title: 'Update failed',
        text: msg,
        icon: 'error',
        background: '#1e1b1b',
        color: '#fecaca',
        confirmButtonColor: '#ef4444'
      });
      return;
    }

    this.saving = true;
    this.error = null;

    this.service.update(this.selectedId, dto).subscribe({
      next: () => {
        this.saving = false;

        Swal.fire({
          title: 'Updated',
          text: `Incident Type ${this.selectedId} updated successfully.`,
          icon: 'success',
          background: '#0f172a',
          color: '#eaf2ff',
          confirmButtonColor: '#1d4ed8'
        });

        this.fetchDetails(this.selectedId!);
      },
      error: (err: any) => {
        this.saving = false;
        const msg = this.readError(err, 'Failed to update Incident Type.');
        this.error = msg;

        Swal.fire({
          title: 'Update failed',
          text: msg,
          icon: 'error',
          background: '#1e1b1b',
          color: '#fecaca',
          confirmButtonColor: '#ef4444'
        });
      }
    });
  }

  cancel(): void {
    this.router.navigate(['/app/incident-types']);
  }

  private enableDetailsFields(): void {
    this.form.controls.name.enable({ emitEvent: false });
    this.form.controls.description.enable({ emitEvent: false });
    this.form.controls.severity.enable({ emitEvent: false });
  }

  private disableDetailsFields(resetValues = false): void {
    this.form.controls.name.disable({ emitEvent: false });
    this.form.controls.description.disable({ emitEvent: false });
    this.form.controls.severity.disable({ emitEvent: false });

    if (resetValues) {
      this.form.patchValue({ name: '', description: '', severity: '' }, { emitEvent: false });
    }
  }

  private normalizeSeverity(v: any): string {
    const s = (v ?? '').toString().trim().toUpperCase();
    return this.allowedSeverities.has(s) ? s : '';
  }

  private readError(err: any, fallback: string): string {
    return err?.error?.error || err?.error?.message || err?.message || fallback;
  }
}
