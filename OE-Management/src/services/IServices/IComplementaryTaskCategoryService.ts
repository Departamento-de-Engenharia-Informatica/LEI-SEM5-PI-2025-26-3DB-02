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
     * Retrieves all available complementary task categories.
     */
    listAll(): Promise<Result<IComplementaryTaskCategoryDTO[]>>;

    getByCode(code: string): Promise<Result<IComplementaryTaskCategoryDTO>>;
    updateCategory(code: string, dto: IComplementaryTaskCategoryDTO): Promise<Result<IComplementaryTaskCategoryDTO>>;
    deleteCategory(code: string): Promise<Result<void>>;
}