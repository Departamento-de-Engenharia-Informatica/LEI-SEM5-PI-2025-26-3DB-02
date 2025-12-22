/**
 * Interface for ComplementaryTaskCategory Service.
 * Defines business logic operations for managing task categories.
 */
import { Result } from "../../core/logic/Result";
import { IComplementaryTaskCategoryDTO } from "../../dto/IComplementaryTaskCategoryDTO";

export interface IComplementaryTaskCategoryService {
    /**
     * Creates and persists a new task category.
     */
    createCategory(categoryDTO: IComplementaryTaskCategoryDTO): Promise<Result<IComplementaryTaskCategoryDTO>>;

    /**
     * Retrieves a single category based on its unique code.
     */
    getCategoryByCode(code: string): Promise<Result<IComplementaryTaskCategoryDTO>>;

    /**
     * Retrieves all task categories registered in the system.
     */
    listAll(): Promise<Result<IComplementaryTaskCategoryDTO[]>>;
}