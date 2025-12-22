/**
 * Complementary Task Category Persistence Interface
 * * Represents the raw data structure of a Category as stored in MongoDB.
 */
export interface IComplementaryTaskCategoryPersistence {
    // Unique identifier used to map the Domain ID to the database
    domainId: string;

    // The name of the task category
    name: string;

    // Description of the category's purpose
    description: string;

    // Optional estimated duration for tasks in this category
    duration?: number;
}