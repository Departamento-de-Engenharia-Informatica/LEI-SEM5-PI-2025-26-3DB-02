import { UnavailabilityWindowDto } from '../../operational-staff/models/operational-staff.dto';

export interface QualificationDTO {
  id: string;
  description: string;
}

export interface ResourceDTO {
  id: string;
  name: string;
  active: boolean;
  availabilityType: 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE';
  resourceType: string;
  setupTime?: number | null;
  capacity?: {
    containersPerHour?: number | null;
    containersPerTrip?: number | null;
    avgSpeedKmPerHour?: number | null;
  };
  unavailabilityWindow?: UnavailabilityWindowDto[] | null;
  qualifications: QualificationDTO[] | null;
  dockId?: string | null;
}

export interface CreatingResourceDTO {
  name: string;
  resourceType: string;
  setupTime?: number | null;
  capacity?: {
    containersPerHour?: number | null;
    containersPerTrip?: number | null;
    avgSpeedKmPerHour?: number | null;
  };
  qualifications: QualificationDTO[] | null;  // Aqui está a correção: usa QualificationDTO em vez de string[]
  dockId?: string | null;
}


export type AvailabilityType = 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE';
