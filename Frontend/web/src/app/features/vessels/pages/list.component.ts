import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms'; // Import FormsModule here
import { VesselService } from '../services/vessel.service';
import { VesselTypeService } from '../../vessel-types/services/vessel-type.service';
import { VesselTypeDto } from '../../vessel-types/models/vessel-type.dto'; // Import VesselType model

@Component({
  selector: 'app-vessel-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.scss']
})
export class VesselListComponent {
  private svc = inject(VesselService);
  private vesselTypeSvc = inject(VesselTypeService);

  vesselsList: any[] = [];
  vesselTypes: VesselTypeDto[] = [];  // Define vesselTypes as an array of VesselType objects
  imoCode: string = '';
  vesselName: string = '';
  operatorName: string = '';
  vesselTypeId: string = '';
  isLoading: boolean = false;
  errorMessage: string | null = null;

  // Results per search operation
  vesselByImo: any;
  vesselByName: any;
  vesselByOperator: any;
  vesselsByVesselType: any[] = [];

  loadingImo = false;
  loadingName = false;
  loadingOperator = false;
  loadingVesselType = false;

  errorImo: string | null = null;
  errorName: string | null = null;
  errorOperator: string | null = null;
  errorVesselType: string | null = null;

  ngOnInit(): void {
    this.vesselTypeSvc.getAll().subscribe({
      next: (types) => {
        this.vesselTypes = types;
      },
      error: () => {
        this.errorMessage = 'Failed to load vessel types.';
      }
    });
  }

  // Fetch all vessels
  loadAllVessels() {
    this.isLoading = true;
    this.svc.getAll().subscribe({
      next: (data) => {
        this.vesselsList = data;
        this.isLoading = false;
      },
      error: () => {
        this.errorMessage = 'Failed to load vessels.';
        this.isLoading = false;
      }
    });
  }

  // Fetch by IMO Code
  fetchByImo() {
    this.loadingImo = true;
    this.svc.getById(Number(this.imoCode)).subscribe({
      next: (data) => {
        this.vesselByImo = data;
        this.loadingImo = false;
      },
      error: (err) => {
        this.errorImo = err?.error?.message || 'Failed to fetch by IMO';
        this.loadingImo = false;
      }
    });
  }

  // Fetch by Vessel Name
  fetchByName() {
    this.loadingName = true;
    this.svc.getByName(this.vesselName).subscribe({
      next: (data) => {
        this.vesselByName = data;
        this.loadingName = false;
      },
      error: (err) => {
        this.errorName = err?.error?.message || 'Failed to fetch by Name';
        this.loadingName = false;
      }
    });
  }

  // Fetch by Operator Name
  fetchByOperator() {
    this.loadingOperator = true;
    const operator = this.operatorName;
    this.svc.getByOperator(operator).subscribe({
      next: (data) => {
        this.vesselByOperator = data;
        this.loadingOperator = false;
      },
      error: (err) => {
        this.errorOperator = err?.error?.message || 'Failed to fetch by Operator';
        this.loadingOperator = false;
      }
    });
  }

  // Fetch by Vessel Type
  fetchByVesselType() {
    this.loadingVesselType = true;
    const selectedVesselType = this.vesselTypeId;

    if (selectedVesselType) {
      // Find the vessel type from the list
      const selectedType = this.vesselTypes.find(type => `${type.id.firstName} ${type.id.lastName}` === selectedVesselType);

      if (selectedType) {
        // Now call the service with the full VesselType object, not just the concatenated name string
        this.svc.getByVesselType(selectedType).subscribe({
          next: (data) => {
            this.vesselsByVesselType = data;
            this.loadingVesselType = false;
          },
          error: (err) => {
            this.errorVesselType = err?.error?.message || 'Failed to fetch by Vessel Type';
            this.loadingVesselType = false;
          }
        });
      } else {
        this.errorVesselType = 'Invalid Vessel Type selected.';
        this.loadingVesselType = false;
      }
    } else {
      this.errorVesselType = 'Invalid Vessel Type selected.';
      this.loadingVesselType = false;
    }
  }

  // Getter method to return vessels list
  getVessels() {
    return this.vesselsList;
  }

  // Getter methods for loading and error states
  getLoadingState() {
    return this.isLoading;
  }

  getErrorMessage() {
    return this.errorMessage;
  }
}
