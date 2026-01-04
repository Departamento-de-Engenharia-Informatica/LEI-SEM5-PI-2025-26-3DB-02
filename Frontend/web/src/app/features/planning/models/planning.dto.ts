// planning.dto.ts (relevant parts)

export interface ScheduleDailyRequestDto {
  date: string;
}

export interface ScheduleDailyGeneticRequestDto {
  date: string;
  populationSize?: number;
  generations?: number;
  mutationRate?: number;
  maxTimeSeconds?: number;
  mode?: 'single' | 'multi';
}

export interface DailyPlanDto {
  date: string;
  totalDelayMinutes: number;
  scheduledVessels: number;
  assignments?: ScheduledAssignmentDto[] | null;
  warnings?: string[] | null;
}

export interface ScheduledAssignmentDto {
  vesselId: string;
  dockId?: string | null;
  craneId?: string | null;
  storageId?: string | null;
  staffIds?: string[] | null;
  startHour: number;
  endHour: number;
  arrivalHour: number;
  desiredDepartureHour: number;
  delayMinutes: number;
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

