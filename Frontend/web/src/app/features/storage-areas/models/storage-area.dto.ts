import { CreatingResourceDTO } from '../../resources/models/resource.dto';
import { UnavailabilityWindowDto } from '../../operational-staff/models/operational-staff.dto';
import { VesselTypeDto } from '../../vessel-types/models/vessel-type.dto';
//import { DockDto } from '../../docks/models/dock.dto';

export type AvailabilityType = 'Active' | 'Unavailable' | 'OutOfService';

// Define `Name` type correctly
export interface Name {
  firstName: string;
  lastName: string;
}

export interface Location {
  terminalName: string;
  berthCode: string;
}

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

// Define DTO for Teu Capacity
export interface TeuCapacityDto {
  capacity: number;
}

// Enum for Storage Type
export type Storagetype = 'Yard' | 'Warehouse';

// DTO for Location
export interface LocationDto {
  terminalName: string;
  berthCode: string;
}

// DTO for Storage Area
export interface StorageAreaDto {
  id: string;
  type: Storagetype;
  maximumCapacity: TeuCapacityDto;
  currentOccupancy: TeuCapacityDto;
  location: LocationDto;
  complementaryInformation?: string;
  docks: DockDto[]; // This now correctly references DockDto
}

// DTO for Creating a Storage Area (this is used when creating new storage areas)
export interface CreatingStorageAreaDto {
  id: string;
  type: Storagetype;
  maximumCapacity: TeuCapacityDto;
  currentOccupancy: TeuCapacityDto;
  location: LocationDto;
  complementaryInformation?: string;
  docks?: DockDto[]; // Array of Docks for a new Storage Area
}
