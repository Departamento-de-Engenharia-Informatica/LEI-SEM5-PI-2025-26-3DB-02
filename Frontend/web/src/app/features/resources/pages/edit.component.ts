import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { ResourceService } from '../services/resource.service';
import { ResourceDTO } from '../models/resource.dto';

@Component({
  standalone: true,
  selector: 'app-resource-edit',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './edit.component.html',
  styleUrls: ['./edit.component.scss'],
})
export class ResourceEditComponent {
  private fb = inject(FormBuilder);
  private svc = inject(ResourceService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  resourceId = this.route.snapshot.paramMap.get('id') || '';

  form = this.fb.group({
    id: ['', [Validators.required, Validators.minLength(3)]],
    name: ['', [Validators.required, Validators.minLength(2)]],
    resourceType: ['', [Validators.required]],
    availabilityType: ['ACTIVE', [Validators.required]],
    qualifications: this.fb.array([]),
    setupTime: [0],
    capacity: this.fb.group({
      containersPerHour: [0],
      containersPerTrip: [0],
      avgSpeedKmPerHour: [0],
    }),
    dockId: [''],
  });



  ngOnInit() {
    this.svc.getById(this.resourceId).subscribe((resource: ResourceDTO) => {
      this.form.patchValue({
        id: resource.id ?? '',
        name: resource.name ?? '',
        resourceType: resource.resourceType ?? '',
        availabilityType: resource.availabilityType ?? 'ACTIVE',
        qualifications: resource.qualifications?.map(q => q.id) ?? [],
        setupTime: resource.setupTime ?? null,
        capacity: resource.capacity ?? {
          containersPerHour: null,
          containersPerTrip: null,
          avgSpeedKmPerHour: null
        },
        dockId: resource.dockId ?? null,
      });
    });
  }



  submit(): void {
    if (this.form.invalid) return;

    const updatedResource = this.form.value as unknown as ResourceDTO;

    this.svc.edit(this.resourceId, updatedResource).subscribe({
      next: () => {
        alert('Resource updated!');
        this.router.navigate(['/resources']);
      },
      error: (err: any) => {
        alert(err?.error?.message ?? 'Error occurred');
      }
    });
  }



  cancel() {
    this.router.navigate(['/resources']);
  }
}
