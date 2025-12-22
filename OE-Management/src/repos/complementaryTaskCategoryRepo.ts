/**
 * Mongoose implementation of the ComplementaryTaskCategory Repository.
 * Handles database operations for task categories.
 */
import { Service, Inject } from 'typedi';
import { Model, Document } from 'mongoose';
import { IComplementaryTaskCategoryRepo } from "./IRepos/IComplementaryTaskCategoryRepo";
import { ComplementaryTaskCategory } from "../domain/complementaryTask/ComplementaryTaskCategory";
import { ComplementaryTaskCategoryMap } from "../mappers/ComplementaryTaskCategoryMap";
import { IComplementaryTaskCategoryPersistence } from '../dataschema/IComplementaryTaskCategoryPersistence';
import { CTCCode } from '../domain/complementaryTask/CTCCode';
import config from '../config';

@Service({ name: config.services.complementaryTaskCategory.name })
export default class ComplementaryTaskCategoryRepo implements IComplementaryTaskCategoryRepo {
    constructor(
        @Inject('complementaryTaskCategorySchema') private categorySchema : Model<IComplementaryTaskCategoryPersistence & Document>
    ) {}

    public async exists(category: ComplementaryTaskCategory): Promise<boolean> {
        const idX = category.code.value;
        const res = await this.categorySchema.findOne({ domainId: idX });
        return !!res;
    }

    public async save(category: ComplementaryTaskCategory): Promise<ComplementaryTaskCategory> {
        const query = { domainId: category.code.value };
        const rawCategory = ComplementaryTaskCategoryMap.toPersistence(category);

        const categoryDocument = await this.categorySchema.findOne(query);

        if (categoryDocument) {
            categoryDocument.name = rawCategory.name;
            categoryDocument.description = rawCategory.description;
            categoryDocument.duration = rawCategory.duration;
            await categoryDocument.save();
            return ComplementaryTaskCategoryMap.toDomain(categoryDocument);
        } else {
            const created = await this.categorySchema.create(rawCategory);
            return ComplementaryTaskCategoryMap.toDomain(created);
        }
    }

    public async findByCode(code: string | CTCCode): Promise<ComplementaryTaskCategory | null> {
        const value = code instanceof CTCCode ? code.value : code;
        const record = await this.categorySchema.findOne({ domainId: value });

        if (record) {
            return ComplementaryTaskCategoryMap.toDomain(record);
        }
        return null;
    }
}