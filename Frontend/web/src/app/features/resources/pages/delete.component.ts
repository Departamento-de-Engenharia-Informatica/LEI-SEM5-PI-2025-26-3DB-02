import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { ResourceService } from '../services/resource.service';

@Component({
  standalone: true,
  selector: 'app-resource-delete',
  imports: [CommonModule],
  templateUrl: './delete.component.html',
  styleUrls: ['./delete.component.scss'],
})
export class ResourceDeleteComponent {
  private svc = inject(ResourceService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  resourceId = this.route.snapshot.paramMap.get('id') || '';

  delete() {
    if (confirm('Are you sure you want to delete this resource?')) {
      this.svc.delete(this.resourceId).subscribe({
        next: () => {
          alert('Resource deleted successfully');
          this.router.navigate(['/resources']);
        },
        error: (err) => {
          alert(err?.error?.message ?? 'Error deleting resource');
        },
      });
    }
  }

  cancel() {
    this.router.navigate(['/resources']);
  }
}
