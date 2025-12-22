/**
 * Implementation of the ComplementaryTaskCategory Service.
 * Coordinates domain entities and repositories to fulfill category business rules.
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
export default class ComplementaryTaskCategoryService implements IComplementaryTaskCategoryService {
    constructor(
        @Inject(config.repos.complementaryTaskCategory.name) private categoryRepo: IComplementaryTaskCategoryRepo
    ) {}

    public async createCategory(categoryDTO: IComplementaryTaskCategoryDTO): Promise<Result<IComplementaryTaskCategoryDTO>> {
        try {
            // Creates and validates the Category Code Value Object
            const codeOrError = CTCCode.create(categoryDTO.code);
            if (codeOrError.isFailure) return Result.fail<IComplementaryTaskCategoryDTO>(codeOrError.errorValue());

            // Ensures category uniqueness
            const exists = await this.categoryRepo.findByCode(codeOrError.getValue());
            if (exists) return Result.fail<IComplementaryTaskCategoryDTO>("Category code already exists");

            // Creates the Domain Entity
            const categoryOrError = ComplementaryTaskCategory.create(
                {
                    name: categoryDTO.name,
                    description: categoryDTO.description,
                    duration: categoryDTO.duration
                },
                codeOrError.getValue()
            );

            if (categoryOrError.isFailure) return Result.fail<IComplementaryTaskCategoryDTO>(categoryOrError.errorValue());

            const categoryResult = categoryOrError.getValue();
            await this.categoryRepo.save(categoryResult); // Persistence

            return Result.ok<IComplementaryTaskCategoryDTO>(ComplementaryTaskCategoryMap.toDTO(categoryResult));

        } catch (e) {
            throw e;
        }
    }

    public async getCategoryByCode(code: string): Promise<Result<IComplementaryTaskCategoryDTO>> {
        try {
            const category = await this.categoryRepo.findByCode(code);
            if (!category) return Result.fail<IComplementaryTaskCategoryDTO>("Category not found");

            return Result.ok<IComplementaryTaskCategoryDTO>(ComplementaryTaskCategoryMap.toDTO(category));
        } catch (e) {
            throw e;
        }
    }

    public async listAll(): Promise<Result<IComplementaryTaskCategoryDTO[]>> {
        try {
            const categories = await this.categoryRepo.findAll();
            const dtos = categories.map(cat => ComplementaryTaskCategoryMap.toDTO(cat));
            return Result.ok<IComplementaryTaskCategoryDTO[]>(dtos);
        } catch (e) {
            throw e;
        }
    }
}