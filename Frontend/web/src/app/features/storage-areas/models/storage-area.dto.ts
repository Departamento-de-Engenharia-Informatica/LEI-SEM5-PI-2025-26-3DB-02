import { DockDto } from '../../docks/models/dock.dto';

export interface TeuCapacityDto {
  capacity: number;
}

// Backend is currently sending a string like "Normal"
export type Storagetype = 'Yard' | 'Warehouse';

export interface LocationDto {
  terminalName: string;
  berthCode: string;
}

export interface StorageAreaDto {
  id: string;
  type: Storagetype;
  maximumCapacity: TeuCapacityDto;
  currentOccupancy: TeuCapacityDto;
  location: LocationDto;
  complementaryInformation?: string;
  docks: DockDto[];
}

export interface CreatingStorageAreaDto {
  id: string;
  type: Storagetype;
  maximumCapacity: TeuCapacityDto;
  currentOccupancy: TeuCapacityDto;
  location: LocationDto;
  complementaryInformation?: string;
  docks?: DockDto[];
}
