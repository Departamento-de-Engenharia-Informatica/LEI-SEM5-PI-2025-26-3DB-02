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

import { Service, Inject } from 'typedi';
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
     * Creates an instance of ComplementaryTaskCategoryService.
     *
     * @param categoryRepo Repository used to persist and query task categories
     */
    constructor(
        @Inject(config.repos.complementaryTaskCategory.name)
        private categoryRepo: IComplementaryTaskCategoryRepo
    ) {}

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
            // Propagate unexpected errors to the global error handler
            throw e;
        }
    }
}
