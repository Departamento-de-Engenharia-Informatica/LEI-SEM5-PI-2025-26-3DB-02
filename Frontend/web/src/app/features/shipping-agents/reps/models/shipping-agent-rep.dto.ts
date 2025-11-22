// ---- VALUE OBJECTS ----
export interface NameDto {
  firstName: string;
  lastName: string;
}

export interface ScalingRequestDto {
  id: string;
  description: string;
  status: string;
}

export interface TaxNumberDto {
  entityID: string;   // matches backend JSON: "org": { "entityID": "123456789" }
}

// ---- CREATE DTO ----
export interface CreateShippingAgentRepDto {
  citizenId: string;           // plain string
  name: NameDto;               // VO
  nationality: string;
  scalingRequest: ScalingRequestDto;
  org: string;                 // tax number string (what backend expects on create)
}

// ---- READ DTO ----
export interface ShippingAgentRepDto {
  citizenId: string;           // plain string
  name: NameDto;               // VO
  nationality: string;
  scalingRequest: ScalingRequestDto;
  org: TaxNumberDto;           // <-- object with entityID from backend
}

// ---- HELPERS ----
export function wrapName(full: string): NameDto {
  const clean = full.trim().replace(/\s+/g, ' ');
  const parts = clean.split(' ');
  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(' ')
  };
}

export function wrapCitizenId(id: string): string {
  return id.trim();
}

export function wrapOrg(id: string): string {
  return id.trim();
}

export function wrapScalingRequest(description: string, status: string, id: string): ScalingRequestDto {
  return {
    id: id.trim(),
    description: description.trim(),
    status
  };
}
