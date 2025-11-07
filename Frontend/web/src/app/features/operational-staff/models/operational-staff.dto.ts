// ---- Enums usados no frontend (em string, para facilidade nos <select>) ----
export type AvailabilityType = 'Active' | 'Unavailable' | 'OutOfService';
export type Recurrence = 'None' | 'Weekly';
export type UnavailabilityKind = 'Maintenance' | 'ContractLimit' | 'Leave' | 'Training' | 'Other';

// ---- DTOs auxiliares usados no serviço ou nas forms ----
export interface QualificationDto {
  id: string;
  description: string;
}

export interface ShiftDto {
  start: string;               // ISO UTC
  end: string;                 // ISO UTC
  until?: string | null;       // ISO UTC or null
  recurrence: Recurrence | number; // Accept string or enum numeric from backend
}

export interface UnavailabilityWindowDto {
  start: string;               // ISO UTC
  end: string;                 // ISO UTC
  reason: string;
  kind: UnavailabilityKind | number; // Accept string or numeric enum
}

// ---- O DTO principal da listagem de Staff ----
export interface OperationalStaffDto {
  id: string;                 // mecanographic number (10 dígitos)
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  active: boolean;
  availability: AvailabilityType | number; // can come as numeric enum from backend

  qualifications: QualificationDto[];
  shifts: ShiftDto[];
  unavailabilityWindows: UnavailabilityWindowDto[];
}

// ---- DTOs de update usados para enviar para a API ----

export interface UpdateContactDto {
  email?: string;
  phoneNumber?: string;
}

export interface UpdateAvailabilityDto {
  availability: AvailabilityType;
  window: UnavailabilityWindowDto | null;
}

export interface CreatingOperationalStaffDto {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  availability: AvailabilityType;
}
