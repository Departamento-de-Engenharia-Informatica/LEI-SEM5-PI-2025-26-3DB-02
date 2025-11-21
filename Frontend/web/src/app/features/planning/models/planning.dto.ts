export interface ScheduleDailyRequestDto {
  date: string; // Formato ISO string (ex: '2025-02-14')
}

export interface DailyPlanDto {
  date: string;   // Formato ISO string (ex: '2025-02-14')
  totalDelayMinutes: number;   // Total de minutos de atraso
  scheduledVessels: number;   // Número de navios agendados
  assignments?: ScheduledAssignmentDto[] | null;  // Atribuições agendadas para os navios
  warnings?: string[] | null;  // Avisos gerados pelo algoritmo
}

export interface ScheduledAssignmentDto {
  vesselId: string | null;
  dockId?: string | null;
  craneId?: string | null;
  storageId?: string | null;
  staffIds?: string[] | null;
  startHour: number;            // Hora de início do descarregamento
  endHour: number;              // Hora de término do carregamento
  arrivalHour: number;          // Hora estimada de chegada (ETA)
  desiredDepartureHour: number; // Hora desejada de partida
  delayMinutes: number;         // Atraso em minutos
}

