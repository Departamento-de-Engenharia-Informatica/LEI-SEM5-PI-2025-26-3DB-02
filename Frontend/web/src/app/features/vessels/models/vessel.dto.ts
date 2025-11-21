// vessel.dto.ts
import { VesselTypeDto, NameDto, flattenName, wrapName } from '../../vessel-types/models/vessel-type.dto'; // Adjust path if needed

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
