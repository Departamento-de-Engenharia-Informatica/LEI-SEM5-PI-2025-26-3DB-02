export interface NameDto {
  firstName: string;   // Agora inclui firstName e lastName
  lastName: string;
}
export interface VesselDimensionDto { length: number; width: number; height: number; }
export interface TeuCapacityDto { capacity: number; }

export interface VesselTypeDto {
  id: NameDto;
  description: string;
  dimension: VesselDimensionDto;
  maxCapacity: TeuCapacityDto; }

export interface CreatingVesselTypeDto {
  id: NameDto; // { entityID: "Container Ship" }
  description: string;
  dimension: VesselDimensionDto;
  maxCapacity: TeuCapacityDto;
}

// Função para transformar o id de string para o formato esperado
export function wrapName(id: string): NameDto {
  const [firstName, lastName] = id.split(' '); // Divide a string em firstName e lastName
  return { firstName: firstName.trim(), lastName: lastName.trim() };
}

// Função inversa — converte NameDto de volta para string (seguindo wrapName)
export function flattenName(n?: NameDto | null): string {
  if (!n) return '';
  const parts = [n.firstName, n.lastName].filter(p => p && p.trim() !== '');
  return parts.join(' ').trim();
}
