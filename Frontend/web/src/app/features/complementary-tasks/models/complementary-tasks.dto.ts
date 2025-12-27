export interface IComplementaryTaskCategoryDTO {
  code: string;
  name: string;
  description?: string;
  duration?: number;
}

export interface IComplementaryTaskDTO {
  id: string;
  category: IComplementaryTaskCategoryDTO;
  responsibleTeam: string;
  startTime: string;
  endTime?: string;
  status: string;
  impactsOperations: boolean;
  vveId: string;
  vesselName?: string;
}

export interface ComplementaryTaskFilters {
  vveId?: string;
  status?: string;
  vesselName?: string;
}
