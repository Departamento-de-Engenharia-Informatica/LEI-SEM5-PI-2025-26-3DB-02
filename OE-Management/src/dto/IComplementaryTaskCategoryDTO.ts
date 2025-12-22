/**
 * Complementary Task Category DTO
 * * Defines the data structure for categorizing complementary tasks.
 */

export interface IComplementaryTaskCategoryDTO {
    // Unique alphanumeric code for the category
    code: string;

    // Friendly name of the category
    name: string;

    // Detailed description of what the category entails
    description: string;

    // Optional estimated duration in minutes/hours
    duration?: number;
}