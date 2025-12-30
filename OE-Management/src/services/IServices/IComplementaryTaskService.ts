/**
 * Interface for ComplementaryTask Service.
 * Defines business logic operations for the lifecycle of complementary tasks.
 */
import { Result } from "../../core/logic/Result";
import { IComplementaryTaskDTO } from "../../dto/IComplementaryTaskDTO";

export interface IComplementaryTaskService {
    /**
     * Records a new task associated with a specific vessel visit.
     */
    recordTask(taskDTO: IComplementaryTaskDTO): Promise<Result<IComplementaryTaskDTO>>;

    /**
     * Lists tasks filtered by criteria such as status or vessel.
     */
    listTasks(filters: any): Promise<Result<IComplementaryTaskDTO[]>>;

    /**
     * Updates a task's status to completed.
     */
    updateTask(taskDTO: IComplementaryTaskDTO): Promise<Result<IComplementaryTaskDTO>>;
}