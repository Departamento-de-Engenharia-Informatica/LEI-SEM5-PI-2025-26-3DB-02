export type Status = 'InProgress' | 'Submitted' | 'Approved' | 'Rejected' | 'Cancelled';
export type CargoType = 'General' | 'Reefer' | 'Hazmat' | 'Oversize' | 'Dangerous';

export interface NameDto {
  firstName: string;
  lastName: string;
  entityID: string;
}

export interface CargoSpaceStructDto {
  row: number;
  bay: number;
  tier: number;
}

export interface ContainerDto {
  id: string;   // Container ID, ISO 6346 standard, for example "MSCU6639871"
  description?: string | null;
  spaceStruct: CargoSpaceStructDto;
}

export interface CargoManifestDto {
  id: string;
  description: string;
  cargoType: CargoType | number; // can come as numeric enum from backend
  // Manifest has a boolean attribute (isDangerousOrHazardous) that is true if CargoType is Hazmat or Dangerous
  containers: ContainerDto[] | null;
}

export interface CrewMemberDto {
  citizenId: string;      // for example "200000001"
  name: NameDto;
  nationality: string;
}

export interface CrewInformationDto {
  captainName: string;
  crewMembersNumber: number;
  crewMembers: CrewMemberDto[];
  securityOfficers: NameDto[] | null;
}

// Main DTO
export interface VesselVisitDto {
  id: string;                 // StringId<VesselVisit> for example "Visit-ULCV-001"
  eta: string;                // ISO string (Date) UTC
  etd: string;                // ISO string (Date) UTC
  status: Status;
  dockId: { entityID: string };   // Dock Id
  representativeId: string;       // CitizenId string
  vesselId: number;               // IMO
  justification: string | null;   // Not null if Status is Rejected
  crewInfo: CrewInformationDto | null;
  manifests: CargoManifestDto[] | null;

  // Optional extra info used by 3D and planning
  unloadingMinutes?: number | null;
  loadingMinutes?: number | null;
}

export interface CreatingVesselVisitDto {
  id: string;
  etaUtc: string;                // ISO string (Date) UTC
  etdUtc: string;                // ISO string (Date) UTC
  dockId: string;                // Dock Id
  representativeId: string;      // CitizenId of representative
  crewInfo: CrewInformationDto | null;
  manifests?: CargoManifestDto[] | null;
}

// Partial update while Status is InProgress
export interface UpdatingVesselVisitDto {
  etaUtc: string | null;        // ISO string (Date) UTC
  etdUtc: string | null;        // ISO string (Date) UTC
  crewInfo: CrewInformationDto | null;
  manifests?: CargoManifestDto[] | null;
  // Id and Status never change in this endpoint
}

export interface SearchingVesselVisitDto {
  callerRepId: string;              // required in backend
  vesselImo: string | null;
  status: Status | null;
  representativeId: string | null;
  fromEtaUtc: string | null;         // ISO string (Date) UTC
  toEtaUtc: string | null;           // ISO string (Date) UTC
  fromEtdUtc: string | null;         // ISO string (Date) UTC
  toEtdUtc: string | null;           // ISO string (Date) UTC
}

// Slimmed down DTO for 3D visualisation
// Same fields as VesselVisitDto, but
// - vesselId is string
// - manifests is always an array
// - unloadingMinutes and loadingMinutes are required but nullable
export interface VesselVisit3dDto
  extends Omit<VesselVisitDto, 'vesselId' | 'manifests' | 'unloadingMinutes' | 'loadingMinutes'> {

  // 3D wants this as string
  vesselId: string;

  crewInfo: CrewInformationDto | null;
  manifests: CargoManifestDto[];

  unloadingMinutes: number | null;
  loadingMinutes: number | null;
}
