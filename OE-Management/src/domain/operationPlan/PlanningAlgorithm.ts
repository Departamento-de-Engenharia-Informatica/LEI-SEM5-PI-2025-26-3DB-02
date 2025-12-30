export const ALLOWED_ALGORITHMS = [
    "daily",
    "heuristics",
    "multiple_resources",
    "genetic",
    "auto"
] as const;

export type PlanningAlgorithm = typeof ALLOWED_ALGORITHMS[number];
