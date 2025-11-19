// vessel.dto.ts

export interface NameDto {
  firstName: string;
  lastName: string;
}

export interface Imo {
  number: number;   // matches backend
  entityID: string; // "3456781"
}

// Vessel Dimension
export interface VesselDimensionDto {
  length: number;
  width: number;
  height: number;
}

export interface TeuCapacityDto {
  capacity: number;
}

// Vessel Type
export interface VesselTypeDto {
  id: NameDto;
  description: string;
  dimension: VesselDimensionDto;
  maxCapacity: TeuCapacityDto;
}

// Backend is currently sending a string like "Normal"
export type VesselPriority = 'High' | 'Normal' | 'Low';

// Vessel DTO (what the API returns)
export interface VesselDto {
  id: Imo;
  name: NameDto;
  description: string;
  vesselType: VesselTypeDto;
  priority: VesselPriority;    // <— string
  operator: NameDto;
  ownerId: string;
}

// For creating a new vessel (what you send)
export interface CreatingVesselDto {
  id: Imo;
  name: NameDto;
  description: string;
  vesselType: VesselTypeDto;
  priority: VesselPriority;
  operator: NameDto;
  ownerId: string;
}

// ---------------------------------------------------------------------------------------------- //
// ------------------------------------------- utilities ---------------------------------------- //
// ---------------------------------------------------------------------------------------------- //

export function wrapName(firstName: string, lastName: string): NameDto {
  return { firstName: firstName.trim(), lastName: lastName.trim() };
}

export function flattenName(n?: NameDto | null): string {
  if (!n) return '';
  const parts = [n.firstName, n.lastName].filter(p => p && p.trim() !== '');
  return parts.join(' ').trim();
}

// IMO validation based on the numeric part
export function isValidImo(number: number): boolean {
  const digits = number.toString().padStart(7, '0').split('').map(Number);
  if (digits.length !== 7) return false;

  const sum = digits.slice(0, 6).reduce((acc, digit, idx) => acc + digit * (7 - idx), 0);
  const checkDigit = sum % 10;
  return checkDigit === digits[6];
}

export function imoToString(imo: number): string {
  return imo.toString().padStart(7, '0');
}

export function imoToDisplayString(imo: number): string {
  return `IMO ${imoToString(imo)}`;
}

export class ImoNumber implements Imo {
  number: number;
  entityID: string;

  constructor(raw: number) {
    if (!isValidImo(raw)) {
      throw new Error(`Invalid IMO number '${raw}'`);
    }
    this.number = raw;
    this.entityID = imoToString(raw);
  }

  isValid(): boolean {
    return isValidImo(this.number);
  }

  asString(): string {
    return imoToString(this.number);
  }

  toString(): string {
    return imoToDisplayString(this.number);
  }
}
