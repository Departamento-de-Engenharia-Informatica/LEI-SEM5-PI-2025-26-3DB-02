/**
 * Data Transfer Object for the operation plan generation request.
 */
export interface IGeneratePlanRequestDTO {
    /** Target date for the plan in "YYYY-MM-DD" format */
    date: string;
    /** The specific algorithm logic to be used for scheduling */
    algorithm: 'optimal' | 'heuristic' | 'generic';
}