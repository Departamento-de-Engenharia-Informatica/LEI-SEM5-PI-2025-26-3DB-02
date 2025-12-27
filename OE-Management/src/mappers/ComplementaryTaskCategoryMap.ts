/**
 * ComplementaryTaskCategoryMap
 * * Handles the mapping logic for ComplementaryTaskCategory entities,
 * ensuring clean separation between the domain logic and external data formats.
 */

import { Mapper } from "../core/infra/Mapper";
import { ComplementaryTaskCategory } from "../domain/complementaryTask/ComplementaryTaskCategory";
import { IComplementaryTaskCategoryDTO } from "../dto/IComplementaryTaskCategoryDTO";
import { CTCCode } from "../domain/complementaryTask/CTCCode";

export class ComplementaryTaskCategoryMap extends Mapper<ComplementaryTaskCategory> {

    /**
     * Transforms the Category entity into a DTO.
     */
    public static toDTO(cat: ComplementaryTaskCategory): IComplementaryTaskCategoryDTO {
        return {
            code: cat.code.value,
            name: cat.name,
            description: cat.description,
            duration: cat.duration
        };
    }

    /**
     * Reconstitutes the Domain Entity from raw persistence data.
     */
    public static toDomain(raw: any): ComplementaryTaskCategory {
        const codeOrError = CTCCode.create(raw.domainId || raw.code);
        if (codeOrError.isFailure) return null;
        const catOrError = ComplementaryTaskCategory.create(
            { name: raw.name, description: raw.description, duration: raw.duration },
            codeOrError.getValue()
        );
        return catOrError.isSuccess ? catOrError.getValue() : null;
    }

    /**
     * Prepares the Category entity to be saved in the database.
     */
    public static toPersistence(cat: ComplementaryTaskCategory): any {
        return {
            domainId: cat.code.value,
            name: cat.name,
            description: cat.description,
            duration: cat.duration
        };
    }
}