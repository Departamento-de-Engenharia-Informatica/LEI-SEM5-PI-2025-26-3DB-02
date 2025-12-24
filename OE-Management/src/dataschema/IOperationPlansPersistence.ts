/**
 * Interface representing the persistence schema for the Operation Plans Aggregate.
 * This serves as the master record for a specific day's planning.
 */
export interface IOperationPlansPersistence {
    /** The unique domain identifier for the aggregate (e.g., OPL-XXXXXXXX) */
    domainId: string;
    /** The date the planning is targeted for */
    targetDay: Date;
    /** Accumulated delay across all scheduled vessels for that day */
    totalDelayMinutes: number;
    /** Total count of vessels scheduled in this plan */
    scheduledVessels: number;
    /** The planning logic used (e.g., "daily", "heuristics") */
    algorithm: string;

    /** * Audit Trail Information
     * Tracks who created/updated the record and when.
     */
    audit: {
        createdAt: Date;
        createdBy: string;
        updatedAt: Date;
        updatedBy: string;
        /** Optional field to explain why an update was made */
        reason?: string;
    };

    /** * List of generated plan items.
     * Note: In your current repository implementation, these are stored in a separate collection.
     */
    plans: IOperationPlanPersistence[];

    /** Optional warnings returned by the planning algorithm (e.g., resource shortages) */
    warnings?: string[];
}