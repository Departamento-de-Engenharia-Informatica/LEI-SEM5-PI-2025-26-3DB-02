/**
 * Interface representing the persistence schema for the Operation Plans Aggregate.
 * This serves as the master record (Aggregate Root) for a specific day's operational planning.
 */
export interface IOperationPlansPersistence {
    /** * The unique domain identifier for the aggregate (e.g., OPL-XXXXXXXX).
     * This is used as a foreign key by child operation items.
     */
    domainId: string;

    /** * The specific calendar date for which the planning was generated.
     */
    targetDay: Date;

    /** * Total accumulated delay in minutes across all vessels scheduled for this day.
     */
    totalDelayMinutes: number;

    /** * Total number of vessels successfully scheduled within this daily plan.
     */
    scheduledVessels: number;

    /** * The planning logic or algorithm strategy used (e.g., "daily", "heuristics").
     */
    algorithm: string;

    /** * Consolidated list of unique Vessel Visit Notification IDs (Visit-XXXX).
     * Derived from all child plans to allow for rapid cross-referencing with port visits.
     */
    vvnIds: string[];

    /** * Audit Trail Information.
     * Tracks the creation and update lifecycle, including responsible users and timestamps.
     */
    audit: {
        /** Timestamp of initial creation. */
        createdAt: Date;
        /** Identifier/Email of the user who created the plan. */
        createdBy: string;
        /** Timestamp of the last modification. */
        updatedAt: Date;
        /** Identifier/Email of the user who last updated the plan. */
        updatedBy: string;
        /** Optional explanation for modifications or manual overrides. */
        reason?: string;
    };

    /** * Collection of individual vessel operation plans.
     * Note: While part of the aggregate, these are stored in a secondary collection for better scalability.
     */
    plans: IOperationPlanPersistence[];

    /** * Optional operational warnings or constraints flagged by the planning engine.
     */
    warnings?: string[];
}