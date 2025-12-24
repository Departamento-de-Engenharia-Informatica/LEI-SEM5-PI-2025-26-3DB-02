import { Mapper } from "../core/infra/Mapper";
import { OperationPlans } from "../domain/operationPlan/OperationPlans";
import { IOperationPlansDTO } from "../dto/IOperationPlansDTO";
import { IOperationPlansPersistence } from "../dataschema/IOperationPlansPersistence";
import { OperationPlanMap } from "./OperationPlanMap";
import { UniqueEntityID } from "../core/domain/UniqueEntityID";

/**
 * Data Mapper for the OperationPlans Aggregate Root.
 * Handles complex transformations including child entity collections and audit metadata.
 */
export class OperationPlansMap extends Mapper<OperationPlans> {

    /**
     * Maps the Aggregate to a DTO for API responses.
     * Flattens the AuditInfo into top-level fields for the frontend.
     */
    public static toDTO(plans: OperationPlans): IOperationPlansDTO {
        return {
            id: plans.id.toString(),
            targetDay: plans.targetDay.toISOString().split('T')[0], // Returns YYYY-MM-DD
            totalDelayMinutes: plans.props.totalDelayMinutes,
            scheduledVessels: plans.props.scheduledVessels,
            algorithm: plans.algorithm,
            createdBy: plans.audit.createdBy,
            createdAt: plans.audit.createdAt.toISOString(),
            // Recursively map individual vessel plans
            plans: plans.plans.map(p => OperationPlanMap.toDTO(p)),
            warnings: plans.props.warnings
        };
    }

    /**
     * Maps raw data (Persistence or API) back into the Domain Aggregate.
     * Handles the logic for preview mode vs. persisted records.
     */
    public static toDomain(raw: any): OperationPlans {
        // If it's a preview, we pass undefined to allow the factory to generate a new OPL- ID.
        // Otherwise, we preserve the existing domain ID.
        const domainId = (raw.id === "Without ID just for preview" || !raw.id)
            ? undefined
            : new UniqueEntityID(raw.id);

        const plansOrError = OperationPlans.create(
            {
                targetDay: new Date(raw.targetDay),
                totalDelayMinutes: raw.totalDelayMinutes || 0,
                algorithm: raw.algorithm,
                // Map child entities and filter out any failed mappings
                plans: (raw.plans || []).map(p => OperationPlanMap.toDomain(p)).filter(p => !!p),
                warnings: raw.warnings || []
            },
            raw.author || raw.createdBy,
            domainId
        );

        return plansOrError.isSuccess ? plansOrError.getValue() : null;
    }

    /**
     * Maps the Aggregate to the database schema.
     * Ensures all nested properties and audit trails are correctly formatted.
     */
    public static toPersistence(plans: OperationPlans): any {
        if (!plans) return null;

        return {
            // Safety check: ensure ID exists before conversion
            domainId: plans.id ? plans.id.toString() : "",
            targetDay: plans.targetDay,
            totalDelayMinutes: plans.props.totalDelayMinutes || 0,
            scheduledVessels: plans.props.scheduledVessels || 0,
            algorithm: plans.algorithm || "daily",
            // Deep mapping of the AuditInfo Value Object
            audit: {
                createdAt: plans.audit.createdAt || new Date(),
                createdBy: plans.audit.createdBy || "system",
                updatedAt: plans.audit.updatedAt || new Date(),
                updatedBy: plans.audit.updatedBy || "system",
                reason: plans.audit.reason || ""
            },
            // Map the child entities to their persistence format
            plans: plans.plans.map(p => OperationPlanMap.toPersistence(p)),
            warnings: plans.props.warnings || []
        };
    }
}