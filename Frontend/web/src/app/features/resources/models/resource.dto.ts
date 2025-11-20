import { UnavailabilityWindowDto } from '../../operational-staff/models/operational-staff.dto';

export interface QualificationDTO {
  id: string;
  description: string;
}

// Read model normalizado usado na UI
export interface ResourceDTO {
  id: string;
  name: string;
  active: boolean;
  availabilityType: 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE';
  resourceType: string;

  // Setup em minutos
  setupTime?: number | null;

  // ⬅ NOVO: descrição do setup (SetupDescription do backend)
  setupDescription?: string | null;

  capacity?: {
    containersPerHour?: number | null;
    containersPerTrip?: number | null;
    avgSpeedKmPerHour?: number | null;
  };

  // Janela(s) de indisponibilidade já normalizadas
  unavailabilityWindow?: UnavailabilityWindowDto[] | null;

  qualifications: QualificationDTO[] | null;
  dockId?: string | null;
}

// Shape do POST, alinhado com CreatingResourceDto do backend
export interface CreatingResourceDTO {
  id?: string | null;                          // opcional, o backend aceita
  name: string;
  active?: boolean | null;                     // default true no backend
  resourceType: string;
  availability?: 'Active' | 'Unavailable' | 'OutOfService' | null;

  setupMinutes?: number | null;
  setupDescription?: string | null;

  containersPerHour?: number | null;
  containersPerTrip?: number | null;
  avgSpeedKmPerHour?: number | null;

  unavailStartUtc?: string | null;             // ISO string UTC
  unavailEndUtc?: string | null;
  unavailReason?: string | null;

  qualifications?: QualificationDTO[] | null;
  // dockId NÃO entra aqui – o backend não o conhece neste DTO
}

export interface CreatingResourceForDockDTO {
  id?: string | null;
  name: string;
  active?: boolean | null;
  resourceType: string;
  availabilityType: 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE' | null;

  setupMinutes?: number | null;
  setupDescription?: string | null;

  containersPerHour?: number | null;
  containersPerTrip?: number | null;
  avgSpeedKmPerHour?: number | null;

  unavailStartUtc?: string | null;
  unavailEndUtc?: string | null;
  unavailReason?: string | null;

  qualifications?: QualificationDTO[] | null;
}

// Tipo que já tinhas para o resto da app
export type AvailabilityType = 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE';
