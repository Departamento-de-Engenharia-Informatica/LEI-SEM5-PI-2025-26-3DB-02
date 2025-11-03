import { QualificationDto } from './qualification.dto';

/**
 * Representa um membro de staff operacional.
 * NOTE: MecanographicNumber é uma ENTIDADE no backend,
 * mas no frontend é representada como string (valor do identificador).
 */
export interface OperationalStaffDto {
  id: string;                         // GUID/ID interno
  mecanographicNumber: string;        // entidade no backend → string aqui
  shortName: string;                  // “short name” (Sprint A)
  email: string;
  phone?: string;

  // janela operacional (podes ajustar conforme o backend devolver)
  availabilityWindow?: {
    startUtc: string; // ISO string
    endUtc: string;   // ISO string
  };

  status: 'available' | 'unavailable';

  // qualificações associadas
  qualifications: QualificationDto[];
}
