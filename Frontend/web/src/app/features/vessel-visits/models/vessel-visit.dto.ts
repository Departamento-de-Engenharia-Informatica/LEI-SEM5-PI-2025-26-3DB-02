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
  id: string;   // Container ID (ISO 6346 standard, e.g. "MSCU6639871"). -> ContainerId (tem regras)
  description?: string | null;
  spaceStruct: CargoSpaceStructDto;
}

export interface CargoManifestDto {
  id: string;
  description: string;
  cargoType: CargoType | number; // can come as numeric enum from backend.
  // Manifest has a boolean attribute(isDangerousOrHazardous) that is true if CargoType is either Hazmat or Dangerous!

  containers: ContainerDto[] | null;
}

export interface CrewMemberDto {
  citizenId: string;      // ex: "200000001"
  name: NameDto
  nationality: string;
}


export interface CrewInformationDto {
  captainName: string;
  crewMembersNumber: number;

  crewMembers: CrewMemberDto[];
  securityOfficers: NameDto[] | null;
}



// --- DTOs principais ---
export interface VesselVisitDto {
  id: string;                 // StringId<VesselVisit> (ex.: "Visit-ULCV-001")
  eta: string;                // ISO string (Date) - UTC
  etd: string;                // ISO string (Date) - UTC
  status: Status;
  dockId: { entityID: string };   // Dock Id (string)
  representativeId: string;         // CitizenId string
  vesselId: number;           // IMO
  justification: string | null; // Not Null if Status = Rejected
  crewInfo: CrewInformationDto | null;

  manifests: CargoManifestDto[] | null;
}

export interface CreatingVesselVisitDto {
  id: string;
  etaUtc: string;                // ISO string (Date) - UTC
  etdUtc: string;                // ISO string (Date) - UTC
  dockId: string;        // Dock Id (string)
  representativeId: string;      // CitizenId do Rep (string)
  crewInfo: CrewInformationDto | null;

  manifests?: CargoManifestDto[] | null;
}

// Can partially update vessel visit ONLY if Status = InProgress
export interface UpdatingVesselVisitDto {
  etaUtc: string | null;        // ISO string (Date) - UTC
  etdUtc: string | null;        // ISO string (Date) - UTC
  crewInfo: CrewInformationDto | null;

  manifests?: CargoManifestDto[] | null;
  // (Id/Status nunca mudam neste endpoint)
}

export interface SearchingVesselVisitDto {
  callerRepId: string;              // OBRIGATÓRIO no backend
  vesselImo: string | null;
  status: Status | null;
  representativeId: string | null;
  fromEtaUtc: string | null;         // ISO string (Date) - UTC
  toEtaUtc: string | null;           // ISO string (Date) - UTC
  fromEtdUtc: string | null;         // ISO string (Date) - UTC
  toEtdUtc: string | null;           // ISO string (Date) - UTC
}

