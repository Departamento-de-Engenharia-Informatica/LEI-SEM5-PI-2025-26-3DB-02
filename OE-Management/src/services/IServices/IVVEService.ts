import { Result } from "../../core/logic/Result";
import { IVVEDTO, ICreateVVEDTO } from "../../dto/IVVEDTO";

/**
 * Service interface for managing Vessel Visit Executions (VVE).
 * Orchestrates the business logic between planning data and real-time port operations.
 */
export default interface IVVEService {
    /**
     * Creates a new VVE record based on planned data.
     */
    createVVE(vveDTO: ICreateVVEDTO, userEmail: string): Promise<Result<IVVEDTO>>;

    /**
     * Updates a VVE record with actual berth time and dock location.
     */
    recordBerthing(vveId: string, berthTime: Date, dockId: string, userEmail: string): Promise<Result<IVVEDTO>>;

    /**
     * Retrieves all recorded vessel visit executions.
     */
    getAllVVEs(): Promise<Result<IVVEDTO[]>>;

    /**
     * Retrieves a specific VVE record by its unique domain ID.
     */
    getVVEById?(vveId: string): Promise<Result<IVVEDTO>>;

    cancelVVE(vveId: string, reason: string, userEmail: string): Promise<Result<IVVEDTO>>;

    /**
     * Retrieves Vessel Visit Executions using optional filtering criteria.
     *
     * This method supports the requirements of US 4.1.10 by allowing
     * filtering by date range, vessel identifier and execution status.
     * It also computes operational metrics such as waiting time,
     * berth occupancy and turnaround time.
     *
     * @param filters Object containing optional filter parameters.
     * @returns A list of VVE summary DTOs with calculated metrics.
     */
    searchVVEs(filters: {
        from?: Date;
        to?: Date;
        vesselId?: string;
        status?: string;
    }): Promise<Result<IVVEDTO[]>>;

}