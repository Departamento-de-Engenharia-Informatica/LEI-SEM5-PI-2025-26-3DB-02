export interface VesselVisitExecutionDto {
  id: string;
  vvnId: string;
  vesselId: string;
  actualArrivalTime: string;
  actualBerthTime: string | null;
  actualUnberthTime: string | null;
  actualDepartureTime: string | null;
  actualDockId: string;
  status: string;
  impactsOperations: boolean;
}

export interface CompleteVVEDto {
  actualUnberthTime: string;
  actualDepartureTime: string;
}

