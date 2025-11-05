export interface OperationalStaffDto {
  id: string;                 // mecanographic number (10 dígitos)
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  active: boolean;
  availability: 'Active' | 'Unavailable' | 'OutOfService';

  qualifications: { id: string; description: string }[];
  shifts: {
    start: string;            // ISO
    end: string;              // ISO
    until?: string | null;
    recurrence?: number;      // vem como enum numérico
  }[];
  unavailabilityWindows: {
    start: string; end: string; reason: string;
    kind: number;             // enum numérico
  }[];
}
