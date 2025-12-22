/**
 * Complementary Task Persistence Interface
 * * Represents the raw data structure of a Task as stored in MongoDB.
 * * Uses an embedded Category object for historical data snapshotting.
 */
import { IComplementaryTaskCategoryPersistence } from "./IComplementaryTaskCategoryPersistence";

export interface IComplementaryTaskPersistence {
    // Unique identifier used to map the Domain ID to the database
    domainId: string;

    // Embedded Category persistence object
    category: IComplementaryTaskCategoryPersistence;

    // Team responsible for the task
    responsibleTeam: string;

    // Scheduled or actual start time of the task
    startTime: Date;

    // Optional scheduled or actual end time
    endTime?: Date;

    // Current state of the task (e.g., ongoing, completed)
    status: string;

    // Boolean flag indicating operational interference
    impactsOperations: boolean;

    // Reference identifier for the Vessel Visit Event
    vveId: string;
}