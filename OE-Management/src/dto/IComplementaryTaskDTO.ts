/**
 * Complementary Task DTO
 * * This interface represents the data structure of a Complementary Task
 * when it is transferred over the network (API requests and responses).
 * * All date-related fields are represented as strings to ensure JSON compatibility.
 */

import { IComplementaryTaskCategoryDTO } from "./IComplementaryTaskCategoryDTO";

export interface IComplementaryTaskDTO {
    // Unique identifier of the task
    id: string;

    // Nested category information
    category: IComplementaryTaskCategoryDTO;

    // Name or ID of the team responsible for the task
    responsibleTeam: string;

    // ISO 8601 string representing the start time
    startTime: string;

    // Optional ISO 8601 string representing the end time
    endTime?: string;

    // Current status (e.g., "ongoing", "completed", "cancelled")
    status: string;

    // Boolean flag indicating if the task impacts vessel operations
    impactsOperations: boolean;

    // Vessel Visit Event identifier associated with this task
    vveId: string;
    
    // Vessel name associated with this task and the corresponding Vessel Visit Event identifier (for frontend purposes)
    vesselName?: string;
}