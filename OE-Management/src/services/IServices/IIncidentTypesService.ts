/**
 * Interface for IncidentTypes Service.
 * Defines business logic operations for managing incident types.
 */

import { Result } from "../../core/logic/Result";
import { IIncidentTypeDTO } from "../../dto/IIncidentTypeDTO";

export interface IIncidentTypesService {
    /**
     * Creates and persists a new incident type.
     */
    createType(dto: IIncidentTypeDTO): Promise<Result<IIncidentTypeDTO>>;

    /**
     * Retrieves all available incident types.
     */
    listAll(filters?: {
        parentTypeCode?: string;
        severity?: string;
        name?: string;
    }): Promise<Result<IIncidentTypeDTO[]>>;

    /**
     * Retrieves a single incident type by its code.
     */
    getByCode(code: string): Promise<Result<IIncidentTypeDTO>>;

    /**
     * Updates an existing incident type by code.
     */
    updateType(code: string, dto: IIncidentTypeDTO): Promise<Result<IIncidentTypeDTO>>;

    /**
     * Deletes an incident type by code.
     */
    deleteType(code: string): Promise<Result<void>>;
}
