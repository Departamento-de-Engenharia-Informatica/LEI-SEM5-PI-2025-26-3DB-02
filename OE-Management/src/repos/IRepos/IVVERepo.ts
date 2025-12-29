import { VesselVisitExecution } from "../../domain/vesselVisitExecution/VesselVisitExecution";

/**
 * Repository interface for Vessel Visit Execution (VVE) persistence operations.
 * Defines the contract for managing execution data in the database.
 */
export interface IVVERepo {
    /** Persists a VVE entity using an upsert logic. */
    save(vve: VesselVisitExecution): Promise<VesselVisitExecution>;

    /** Retrieves a VVE by its unique domain identifier (e.g., Visit-XXX-EXE-01). */
    findByDomainId(vveId: string): Promise<VesselVisitExecution | null>;

    /** Retrieves the first execution associated with a specific VVN. */
    findByVvnId(vvnId: string): Promise<VesselVisitExecution | null>;

    /** Retrieves all executions associated with a specific VVN. */
    findAllByVvnId(vvnId: string): Promise<VesselVisitExecution[]>;

    /** Finds an active execution (IN_PROGRESS) for a specific vessel. */
    findInProgressByVessel(vesselId: string): Promise<VesselVisitExecution | null>;

    /** Checks if a specific VVE entity already exists in the database. */
    exists(vve: VesselVisitExecution): Promise<boolean>;

    /** Retrieves all execution records stored in the system. */
    findAll(): Promise<VesselVisitExecution[]>;

    /**
     * Retrieves Vessel Visit Executions using optional filtering criteria.
     *
     * Supported filters:
     * - Date range (from / to) applied to the actual arrival timestamp.
     * - Vessel identifier.
     * - Execution status.
     *
     * This method is used to support analytical queries and operational dashboards,
     * including the requirements defined in US 4.1.10.
     *
     * @param filters Object containing optional filtering parameters.
     * @returns A list of matching Vessel Visit Execution domain entities.
     */
    findByFilters(filters: {
        from?: Date;
        to?: Date;
        vesselId?: string;
        status?: string;
    }): Promise<VesselVisitExecution[]>;

}