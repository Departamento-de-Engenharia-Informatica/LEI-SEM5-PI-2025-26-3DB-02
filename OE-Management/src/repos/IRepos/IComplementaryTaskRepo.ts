/**
 * Interface for ComplementaryTask Repository.
 * Defines the data access contract for specific Complementary Tasks.
 */
import { Repo } from "../../core/infra/Repo";
import { ComplementaryTask } from "../../domain/complementaryTask/ComplementaryTask";
import { ComplementaryTaskId } from "../../domain/complementaryTask/ComplementaryTaskId";

export interface IComplementaryTaskRepo extends Repo<ComplementaryTask> {
    save(task: ComplementaryTask): Promise<ComplementaryTask>;
    findById(id: ComplementaryTaskId | string): Promise<ComplementaryTask | null>;

    /**
     * Finds all tasks associated with a specific Vessel Visit Event (VVE).
     */
    findByVveId(vveId: string): Promise<ComplementaryTask[]>;

    /**
     * Retrieves all complementary tasks in the system.
     */
    findAll(): Promise<ComplementaryTask[]>;

    /**
     * Finds tasks that are currently 'ongoing' and marked as having an operational impact.
     */
    findOngoingImpacting(): Promise<ComplementaryTask[]>;
}