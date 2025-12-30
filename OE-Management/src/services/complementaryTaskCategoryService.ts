/**
 * ComplementaryTaskCategoryService
 *
 * Application service responsible for managing Complementary Task Categories.
 * This service encapsulates all business rules related to category creation
 * and acts as the coordination layer between:
 * - The API layer (DTOs)
 * - The domain model (ComplementaryTaskCategory, CTCCode)
 * - The persistence layer (IComplementaryTaskCategoryRepo)
 */

import { Service, Inject, Container } from 'typedi';
import { IComplementaryTaskCategoryService } from "./IServices/IComplementaryTaskCategoryService";
import { IComplementaryTaskCategoryRepo } from "../repos/IRepos/IComplementaryTaskCategoryRepo";
import { ComplementaryTaskCategory } from "../domain/complementaryTask/ComplementaryTaskCategory";
import { CTCCode } from "../domain/complementaryTask/CTCCode";
import { ComplementaryTaskCategoryMap } from "../mappers/ComplementaryTaskCategoryMap";
import { IComplementaryTaskCategoryDTO } from "../dto/IComplementaryTaskCategoryDTO";
import { Result } from "../core/logic/Result";
import config from '../config';

@Service({ name: config.services.complementaryTaskCategory.name })
export default class ComplementaryTaskCategoryService
    implements IComplementaryTaskCategoryService {

    /**
     * Parameterless constructor.
     * Decouples the service instantiation from its repository dependencies.
     * This prevents the "not a function" or "undefined" errors that often occur
     * when the TypeDI Container has not yet finalized the registration of
     * repositories during the application's initial bootstrap.
     */
    constructor() {}

    /**
     * Lazy-loaded getter for the Category Repository.
     * * Instead of injecting the repository via the constructor, this property
     * resolves the dependency from the TypeDI Container on-demand at runtime.
     * * Key Advantages:
     * 1. Circular Dependency Resolution: Safely handles scenarios where a
     * repository might indirectly reference this service.
     * 2. On-Demand Initialization: Ensures the repository instance is retrieved
     * only when a business logic method (CRUD) is actually executed.
     * 3. Startup Resilience: Guaranteed to work even if the repository
     * registration is delayed due to asynchronous database connections.
     * * @returns {IComplementaryTaskCategoryRepo} The repository instance resolved from the container.
     * @private
     */
    private get categoryRepo(): IComplementaryTaskCategoryRepo {
        return Container.get(config.repos.complementaryTaskCategory.name);
    }

    /**
     * Creates a new Complementary Task Category.
     * @param categoryDTO DTO containing the category data
     * @returns Result.ok(categoryDTO) on success,
     *          Result.fail(message) if validation or uniqueness rules fail
     */
    public async createCategory(
        categoryDTO: IComplementaryTaskCategoryDTO
    ): Promise<Result<IComplementaryTaskCategoryDTO>> {
        try {
            // Validations
            if (typeof categoryDTO.duration !== 'number' || isNaN(categoryDTO.duration)) {
                return Result.fail<IComplementaryTaskCategoryDTO>("Duration must be a valid number.");
            }

            if (categoryDTO.duration <= 0) {
                return Result.fail<IComplementaryTaskCategoryDTO>("Duration must be a positive number.");
            }
            
            // Create and validate the Category Code value object
            const codeOrError = CTCCode.create(categoryDTO.code);
            if (codeOrError.isFailure) {
                return Result.fail<IComplementaryTaskCategoryDTO>(
                    (codeOrError as any).errorValue ?? (codeOrError as any).error
                );
            }

            // Ensure category uniqueness by code
            const exists = await this.categoryRepo.findByCode(codeOrError.getValue());
            if (exists) {
                return Result.fail<IComplementaryTaskCategoryDTO>(
                    'Category code already exists'
                );
            }

            // Create the domain entity
            const categoryOrError = ComplementaryTaskCategory.create(
                {
                    name: categoryDTO.name,
                    description: categoryDTO.description,
                    duration: categoryDTO.duration
                },
                codeOrError.getValue()
            );

            if (categoryOrError.isFailure) {
                return Result.fail<IComplementaryTaskCategoryDTO>(
                    categoryOrError.errorValue
                );
            }

            // Persist the category
            const categoryResult = categoryOrError.getValue();
            await this.categoryRepo.save(categoryResult);

            // Return DTO representation
            return Result.ok<IComplementaryTaskCategoryDTO>(
                ComplementaryTaskCategoryMap.toDTO(categoryResult)
            );

        } catch (e) {
            if (e.message === 'Category code already exists') {
                return Result.fail<IComplementaryTaskCategoryDTO>(e.message);
            }
            // Propagate unexpected errors to the global error handler
            throw e;
        }
    }

    /**
     * Retrieves all available complementary task categories.
     * * @returns Result.ok(IComplementaryTaskCategoryDTO[]) with the list of categories,
     * Result.fail(message) if no categories are found or an error occurs.
     */
    public async listAll(): Promise<Result<IComplementaryTaskCategoryDTO[]>> {
        try {
            const categories = await this.categoryRepo.findAll();

            const categoriesDTO = (categories || []).map(category =>
                ComplementaryTaskCategoryMap.toDTO(category)
            );

            return Result.ok<IComplementaryTaskCategoryDTO[]>(categoriesDTO);
        } catch (e) {
            throw e;
        }
    }

    public async getByCode(code: string): Promise<Result<IComplementaryTaskCategoryDTO>> {
        try {
            const codeOrError = CTCCode.create(code);
            if (codeOrError.isFailure) {
                return Result.fail<IComplementaryTaskCategoryDTO>(codeOrError.errorValue);
            }

            const category = await this.categoryRepo.findByCode(codeOrError.getValue());
            if (!category) {
                return Result.fail<IComplementaryTaskCategoryDTO>('Category not found');
            }

            return Result.ok<IComplementaryTaskCategoryDTO>(
                ComplementaryTaskCategoryMap.toDTO(category)
            );
        } catch (e) {
            throw e;
        }
    }

    public async updateCategory(
        code: string,
        dto: IComplementaryTaskCategoryDTO
    ): Promise<Result<IComplementaryTaskCategoryDTO>> {
        try {
            const codeOrError = CTCCode.create(code);
            if (codeOrError.isFailure) {
                return Result.fail<IComplementaryTaskCategoryDTO>(codeOrError.errorValue);
            }

            const existing = await this.categoryRepo.findByCode(codeOrError.getValue());
            if (!existing) {
                return Result.fail<IComplementaryTaskCategoryDTO>('Category not found');
            }

            if (dto.duration !== undefined && dto.duration <= 0) {
                return Result.fail<IComplementaryTaskCategoryDTO>('Duration must be positive');
            }

            const updatedOrError = ComplementaryTaskCategory.create(
                {
                    name: dto.name ?? existing.name,
                    description: dto.description ?? existing.description,
                    duration: dto.duration ?? existing.duration
                },
                codeOrError.getValue()
            );

            if (updatedOrError.isFailure) {
                return Result.fail<IComplementaryTaskCategoryDTO>(
                    updatedOrError.errorValue
                );
            }

            const saved = await this.categoryRepo.save(updatedOrError.getValue());

            return Result.ok<IComplementaryTaskCategoryDTO>(
                ComplementaryTaskCategoryMap.toDTO(saved)
            );
        } catch (e) {
            throw e;
        }
    }

    public async deleteCategory(code: string): Promise<Result<void>> {
        try {
            const codeOrError = CTCCode.create(code);
            if (codeOrError.isFailure) {
                return Result.fail<void>(codeOrError.errorValue);
            }

            const deleted = await this.categoryRepo.deleteByCode(codeOrError.getValue());
            if (!deleted) {
                return Result.fail<void>('Category not found');
            }

            return Result.ok<void>();
        } catch (e) {
            throw e;
        }
    }
}
