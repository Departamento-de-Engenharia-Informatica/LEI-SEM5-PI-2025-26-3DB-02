export interface ResourceUtilizationQuery {
  resourceId: string;
  type: 'crane' | 'dock' | 'staff';
  startDate: string;
  endDate: string;
}

export interface AssociatedPlan {
  parentPlanId: string;
  targetDay: string;
  algorithm: string;
  operationId: string;
  vvnId: string;
  vesselId: string;
  sequentialId: number;
  startHour: number;
  endHour: number;
  arrivalHour: number;
  desiredDepartureHour: number;
  delayMinutes: number;
  status: string;
}

export interface ResourceUtilizationResult {
  resourceId: string;
  resourceType: string;
  period: { start: string; end: string };
  totalAllocatedHours: number;
  numberOfOperations: number;
  operationPlansIdList: string[];
  associatedPlans: AssociatedPlan[];
  vvnIdsAssociated: string[];
}
