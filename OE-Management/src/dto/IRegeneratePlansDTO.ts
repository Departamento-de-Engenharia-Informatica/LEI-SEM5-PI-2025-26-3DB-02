/**
 * Request DTO to regenerate all Operation Plans for a given day.
 * This overwrites existing plans for that day.
 */
export interface IRegeneratePlansRequestDTO {
    /** Target day in YYYY-MM-DD format. */
    date: string;

    /** Algorithm to use, must be in ALLOWED_ALGORITHMS. */
    algorithm: string;
}

/**
 * Response DTO returned after regeneration.
 */
export interface IRegeneratePlansResponseDTO {
    date: string;
    algorithm: string;

    deletedPlans: number;
    createdPlans: number;

    createdBy: string;
    createdAt: string;
}
