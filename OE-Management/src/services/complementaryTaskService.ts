/**
 * Implementation of the ComplementaryTask Service.
 * Manages task creation and retrieval by coordinating Repo and Category validation.
 */
import { Service, Inject } from 'typedi';
import { IComplementaryTaskService } from "./IServices/IComplementaryTaskService";
import { IComplementaryTaskRepo } from "../repos/IRepos/IComplementaryTaskRepo";
import { IComplementaryTaskCategoryRepo } from "../repos/IRepos/IComplementaryTaskCategoryRepo";
import { ComplementaryTaskMap } from "../mappers/ComplementaryTaskMap";
import { ComplementaryTask } from "../domain/complementaryTask/ComplementaryTask";
import { Result } from "../core/logic/Result";
import { IComplementaryTaskDTO } from '../dto/IComplementaryTaskDTO';
import config from '../config';

@Service({ name: config.services.complementaryTask.name })
export default class ComplementaryTaskService implements IComplementaryTaskService {
    constructor(
        @Inject(config.repos.complementaryTask.name) private taskRepo: IComplementaryTaskRepo,
        @Inject(config.repos.complementaryTaskCategory.name) private categoryRepo: IComplementaryTaskCategoryRepo
    ) {}

    public async recordTask(taskDTO: IComplementaryTaskDTO): Promise<Result<IComplementaryTaskDTO>> {
        try {
            // Validates that the assigned category exists
            const category = await this.categoryRepo.findByCode(taskDTO.category.code);
            if (!category) return Result.fail<IComplementaryTaskDTO>("Category not found");

            // Creates Domain Aggregate
            const taskOrError = ComplementaryTask.create({
                category: category,
                responsibleTeam: taskDTO.responsibleTeam,
                startTime: new Date(taskDTO.startTime),
                status: taskDTO.status as any,
                impactsOperations: taskDTO.impactsOperations,
                vveId: taskDTO.vveId
            });

            if (taskOrError.isFailure) return Result.fail<IComplementaryTaskDTO>(taskOrError.errorValue());

            const taskResult = taskOrError.getValue();
            await this.taskRepo.save(taskResult); // Persistence

            return Result.ok<IComplementaryTaskDTO>(ComplementaryTaskMap.toDTO(taskResult));
        } catch (e) {
            throw e;
        }
    }

    public async listTasks(filters: any): Promise<Result<IComplementaryTaskDTO[]>> {
        // Retrieves tasks using repository filters
        const tasks = await this.taskRepo.findAllWithFilters(filters.vesselId, filters.status);
        const dtos = tasks.map(task => ComplementaryTaskMap.toDTO(task));
        return Result.ok<IComplementaryTaskDTO[]>(dtos);
    }

    public async completeTask(id: string): Promise<Result<IComplementaryTaskDTO>> {
        // Logic to be implemented
        return null;
    }
}