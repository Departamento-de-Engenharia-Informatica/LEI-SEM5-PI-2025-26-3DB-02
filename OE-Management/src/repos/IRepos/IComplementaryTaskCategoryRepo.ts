/**
 * Interface for ComplementaryTaskCategory Repository.
 * Defines the contract for persistence operations related to Task Categories.
 */
import { Repo } from "../../core/infra/Repo";
import { ComplementaryTaskCategory } from "../../domain/complementaryTask/ComplementaryTaskCategory";
import { CTCCode } from "../../domain/complementaryTask/CTCCode";

export interface IComplementaryTaskCategoryRepo extends Repo<ComplementaryTaskCategory> {
    /**
     * Persists a category entity to the database.
     */
    save(category: ComplementaryTaskCategory): Promise<ComplementaryTaskCategory>;

    /**
     * Retrieves a category by its unique domain code.
     */
    findByCode(code: string | CTCCode): Promise<ComplementaryTaskCategory | null>;
    
    /**
     * Retrieves all complementary task categories from the database.
     */
    findAll(): Promise<ComplementaryTaskCategory[]>;

    deleteByCode(code: string | CTCCode): Promise<boolean>;
}