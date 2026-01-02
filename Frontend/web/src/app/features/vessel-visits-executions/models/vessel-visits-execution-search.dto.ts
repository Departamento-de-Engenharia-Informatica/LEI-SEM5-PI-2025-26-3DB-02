export interface VveSearchQuery {
  from?: string;
  to?: string;
  vesselId?: string;
  status?: string;
}

export interface VveSearchResultDto {
  id: string;
  vvnId: string;
  vesselId: string;
  status: string;

  actualArrivalTime: string | null;
  actualBerthTime: string | null;
  actualUnberthTime: string | null;
  actualDepartureTime: string | null;

  actualDockId: string | null;

  waitingForBerthingMinutes: number | null;
  berthOccupancyMinutes: number | null;
  turnaroundMinutes: number | null;

  createdAt?: string;
  updatedAt?: string;
}
