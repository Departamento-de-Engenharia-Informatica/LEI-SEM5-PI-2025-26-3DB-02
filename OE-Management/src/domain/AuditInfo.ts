/**
 * Interface defining the raw properties of the Audit Trail.
 */
export interface IAuditInfoProps {
    createdAt: Date;
    createdBy: string;
    updatedAt: Date;
    updatedBy: string;
    /** Optional field to explain why the record was created or modified */
    reason?: string;
}

/**
 * Value Object representing the Audit Trail for an entity.
 * It tracks creation and update metadata to ensure accountability.
 */
export class AuditInfo {
    public readonly createdAt: Date;
    public readonly createdBy: string;
    public readonly updatedAt: Date;
    public readonly updatedBy: string;
    public readonly reason: string;

    /**
     * Creates a new AuditInfo instance.
     * Initializes creation and update timestamps to the current moment.
     * * @param createdBy - Email or identifier of the user performing the action.
     * @param reason - Optional justification for the operation.
     */
    constructor(createdBy: string, reason: string = "") {
        const now = new Date();
        this.createdAt = now;
        this.createdBy = createdBy;
        this.updatedAt = now;
        this.updatedBy = createdBy;
        this.reason = reason;
    }
}