/**
 * Type defining the valid planning algorithms supported by the system.
 */
export type PlanningAlgorithm = 'daily' | 'heuristics' | 'multipleResources' | 'genetic';

/**
 * Constant array containing all permitted planning algorithms.
 * Used for runtime validation in controllers and domain entities.
 */
export const ALLOWED_ALGORITHMS: PlanningAlgorithm[] = ['daily', 'heuristics', 'multipleResources', 'genetic'];