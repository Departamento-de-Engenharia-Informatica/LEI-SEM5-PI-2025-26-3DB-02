  import {CreatingResourceDTO} from '../../resources/models/resource.dto';
import {UnavailabilityWindowDto} from '../../operational-staff/models/operational-staff.dto';
import {VesselTypeDto} from '../../vessel-types/models/vessel-type.dto';

export type AvailabilityType = 'Active' | 'Unavailable' | 'OutOfService';

export interface DockDto {
  id: string;
  name: Name;
  lengthM: number;
  depthM: number;
  maxDraftM: number;
  location: Location;
  availability: AvailabilityType;
  unavailability?: UnavailabilityWindowDto;
  resources: CreatingResourceDTO[];
  allowedVesselTypes: VesselTypeDto[];
}

export interface CreatingDockDto {
  id: string;
  name: Name;
  lengthM: number;
  depthM: number;
  maxDraftM: number;
  location: Location;
  availability: AvailabilityType;
  unavailability?: UnavailabilityWindowDto;
  resources?: CreatingResourceDTO[];
  allowedVesselTypes?: VesselTypeDto[];
}

export interface Location {
  terminalName: string;
  berthCode: string;
}

export interface Name {
  firstName: string;
  lastName: string;
}
