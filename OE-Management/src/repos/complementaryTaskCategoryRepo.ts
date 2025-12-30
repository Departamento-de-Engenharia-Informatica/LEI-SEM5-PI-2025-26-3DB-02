/**
 * ComplementaryTaskCategoryRepo
 *
 * Mongoose-based repository for the ComplementaryTaskCategory aggregate.
 * This class acts as the persistence adapter responsible for storing and
 * retrieving task category data from MongoDB.
 *
 * Main responsibilities:
 * - Persist ComplementaryTaskCategory aggregates (create or update)
 * - Check category existence by domain identifier (code)
 * - Retrieve categories by their business identifier (CTCCode)
 *
 * Notes:
 * - The category business identifier (CTCCode.value) is stored as `domainId`
 *   in MongoDB and is used as the primary lookup key.
 * - Mapping between layers is handled by ComplementaryTaskCategoryMap:
 *   - Domain to Persistence via `toPersistence`
 *   - Persistence to Domain via `toDomain`
 */

import { Service, Inject, Container } from 'typedi';
import { Model, Document } from 'mongoose';
import { IComplementaryTaskCategoryRepo } from "./IRepos/IComplementaryTaskCategoryRepo";
import { ComplementaryTaskCategory } from "../domain/complementaryTask/ComplementaryTaskCategory";
import { ComplementaryTaskCategoryMap } from "../mappers/ComplementaryTaskCategoryMap";
import { IComplementaryTaskCategoryPersistence } from '../dataschema/IComplementaryTaskCategoryPersistence';
import { CTCCode } from '../domain/complementaryTask/CTCCode';
import config from '../config';

@Service({ name: config.repos.complementaryTaskCategory.name })
export default class ComplementaryTaskCategoryRepo
    implements IComplementaryTaskCategoryRepo {

    /**
     * Parameterless constructor.
     * Prevents the repository from attempting to inject Mongoose models during
     * the early bootstrap phase, ensuring the database connection and schema
     * registration are finalized before the repository is utilized.
     */
    constructor() {}

    /**
     * Lazy-loaded getter for the Mongoose Persistence Model.
     * * Instead of injecting the model via the constructor, this property resolves
     * the 'complementaryTaskCategorySchema' directly from the TypeDI Container
     * only when a database operation (CRUD) is triggered.
     * * This is particularly important for Mongoose models because:
     * 1. It ensures the Mongoose connection is established before model access.
     * 2. It resolves timing issues where Repositories might be instantiated
     * before Loaders have finished registering the Schemas.
     * 3. It uses the specific string identifier 'complementaryTaskCategorySchema'
     * as defined in the dependency injector loaders.
     * * @returns {Model<IComplementaryTaskCategoryPersistence & Document>} The Mongoose model for Task Categories.
     * @private
     */
    private get categorySchema(): Model<IComplementaryTaskCategoryPersistence & Document> {
        return Container.get('complementaryTaskCategorySchema');
    }

    /**
     * Checks whether a category already exists in persistence.
     *
     * The existence check is performed using the category business identifier
     * (CTCCode.value), which is stored as `domainId` in MongoDB.
     *
     * @param category Domain category aggregate
     * @returns true if a category with the same code exists, otherwise false
     */
    public async exists(category: ComplementaryTaskCategory): Promise<boolean> {
        const idX = category.code.value;
        const res = await this.categorySchema.findOne({ domainId: idX });
        return !!res;
    }

    /**
     * Saves a ComplementaryTaskCategory aggregate.
     *
     * Behavior:
     * - If a category with the same domainId already exists, it is updated
     * - Otherwise, a new category document is created
     *
     * @param category Domain category aggregate to persist
     * @returns The persisted category mapped back to a domain aggregate
     */
    public async save(category: ComplementaryTaskCategory): Promise<ComplementaryTaskCategory> {
        try {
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
        } catch (err) {
            if (err.code === 11000) {
                throw new Error('Category code already exists');
            }
            throw err;
        }
    }

    /**
     * Retrieves a category by its code.
     *
     * The lookup accepts either a raw string or a CTCCode value object.
     * Internally, the code value is matched against the `domainId` field.
     *
     * @param code Category code as string or CTCCode
     * @returns The matching category as a domain aggregate, or null if not found
     */
    public async findByCode(
        code: string | CTCCode
    ): Promise<ComplementaryTaskCategory | null> {

        const value = code instanceof CTCCode ? code.value : code;
        const record = await this.categorySchema.findOne({ domainId: value });

        if (record) {
            return ComplementaryTaskCategoryMap.toDomain(record);
        }

        return null;
    }

    /**
     * Retrieves all complementary task categories.
     * This method fetches all persistence records and transforms them into
     * domain entities using the ComplementaryTaskCategoryMap.
     * * @returns A promise resolving to an array of ComplementaryTaskCategory entities.
     */
    public async findAll(): Promise<ComplementaryTaskCategory[]> {
        // 1. Fetch all records from the categories collection
        const records = await this.categorySchema.find();

        // 2. Map each persistence record back to the Domain Aggregate
        return records
            .map(record => ComplementaryTaskCategoryMap.toDomain(record))
            .filter(category => category !== null) as ComplementaryTaskCategory[];
    }

    public async deleteByCode(code: string | CTCCode): Promise<boolean> {
        const value = code instanceof CTCCode ? code.value : code;

        const result = await this.categorySchema.deleteOne({ domainId: value });
        return result.deletedCount === 1;
    }

}