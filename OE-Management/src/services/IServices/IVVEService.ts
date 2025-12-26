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
}