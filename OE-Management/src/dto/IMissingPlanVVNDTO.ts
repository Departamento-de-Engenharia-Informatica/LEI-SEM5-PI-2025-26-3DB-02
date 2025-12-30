/**
 * DTO representing a Vessel Visit Notification that has no Operation Plan.
 * Used by US 4.1.5 "Missing Plans".
 */
export interface IMissingPlanVVNDTO {
    /** VVN identifier, example: "Visit-123". */
    vvnId: string;

    /** Vessel identifier or name, depending on source. */
    vesselId: string;

    /** ETA timestamp (ISO string). */
    eta: string;
}
