export interface ExecutedOperationDto {
  operationPlanId?: string;
  dockId: string;
  craneId: string;
  storageId?: string;
  staffIds?: string[];

  startHour?: number;
  endHour?: number;
  arrivalHour?: number;
  desiredDepartureHour?: number;
  delayMinutes?: number;

  executionNotes?: string;
  isUnplanned: boolean;
}

export interface AddExecutedOperationRequestDto {
  parentOperationPlanId?: string;
  operationPlanId?: string;
  overrides?: Partial<Omit<ExecutedOperationDto, 'operationPlanId' | 'isUnplanned'>>;
  unplannedData?: Omit<ExecutedOperationDto, 'operationPlanId'>;
}

