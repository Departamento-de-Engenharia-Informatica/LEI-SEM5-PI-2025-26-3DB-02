export interface ScheduleDailyRequestDto {
  date: string; // Formato ISO string (ex: '2025-02-14')
}

export interface ScheduleDailyGeneticRequestDto {
  date: string;            // ISO date string
  populationSize: number; // GA population size
  generations: number;    // Number of generations
  mutationRate: number;   // Mutation rate between 0 and 1
  maxTimeSeconds: number; // Time budget for the GA execution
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

export interface PerformanceReportDto {
  initial_congestion_score: number;
  optimized_congestion_score: number;
  improvement_points: number;
  efficiency_gain_percent: number;
  status: string;
}

export interface ProposedAssignmentDto {
  visitId: string;
  vesselImo: string;
  initialDock: string;
  proposedDock: string;
}

export interface RebalanceResultDto {
  performance_report: PerformanceReportDto;
  rebalance_actions: string[];
  proposed_assignments: ProposedAssignmentDto[];
}
